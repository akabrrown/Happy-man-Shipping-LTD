import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { getStaffContext, hasAnyRole } from "@/lib/admin-auth";

const ROLE_ENUM = z.enum([
  "super_admin",
  "ops_manager",
  "uk_warehouse",
  "gh_warehouse",
  "rider",
  "finance",
  "support",
]);

const CreateStaffSchema = z.object({
  fullName: z.string().trim().min(2, "Enter full name").max(120),
  email: z.string().trim().email("Enter a valid email address").max(254),
  phone: z.string().trim().max(30).optional().or(z.literal("")),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
  roles: z.array(ROLE_ENUM).min(1, "Select at least one role"),
  branchId: z.string().uuid().nullable().optional(),
});

const UpdateStaffSchema = z.object({
  userId: z.string().uuid(),
  active: z.boolean().optional(),
  roles: z.array(ROLE_ENUM).min(1).optional(),
  branchId: z.string().uuid().nullable().optional(),
});

function getServiceAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin"])) {
    return NextResponse.json({ error: { message: "Super Admin only" } }, { status: 403 });
  }
  if (ctx.requiresMfa && ctx.aal !== "aal2") {
    return NextResponse.json({ error: { message: "2FA verification required" } }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = CreateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          message: "Please check the staff details.",
          fields: parsed.error.flatten().fieldErrors,
        },
      },
      { status: 400 }
    );
  }

  const admin = getServiceAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: { message: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server." } },
      { status: 503 }
    );
  }

  const { fullName, email, phone, password, roles, branchId } = parsed.data;

  const { data: created, error: createErr } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, phone: phone || undefined },
  });

  if (createErr || !created.user) {
    return NextResponse.json(
      { error: { message: createErr?.message ?? "Could not create staff auth user." } },
      { status: 400 }
    );
  }

  const userId = created.user.id;
  const { error: profErr } = await admin.from("profiles").upsert(
    {
      id: userId,
      kind: "staff",
      full_name: fullName,
      email,
      phone: phone || null,
      active: true,
    },
    { onConflict: "id" }
  );

  if (profErr) {
    return NextResponse.json({ error: { message: profErr.message } }, { status: 500 });
  }

  const roleRows = roles.map((role) => ({
    user_id: userId,
    role,
    branch_id: branchId ?? null,
    granted_by: ctx.userId,
  }));

  const { error: roleErr } = await admin.from("staff_roles").insert(roleRows);
  if (roleErr) {
    return NextResponse.json({ error: { message: roleErr.message } }, { status: 500 });
  }

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    actor_role: "super_admin",
    action: "staff.create",
    entity: "profiles",
    entity_id: userId,
    after: { email, fullName, roles, branchId: branchId ?? null },
  });

  return NextResponse.json(
    {
      staff: {
        id: userId,
        full_name: fullName,
        email,
        phone: phone || null,
        active: true,
        staff_roles: roles.map((role) => ({ role, branch_id: branchId ?? null })),
      },
    },
    { status: 201 }
  );
}

export async function PATCH(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin"])) {
    return NextResponse.json({ error: { message: "Super Admin only" } }, { status: 403 });
  }
  if (ctx.requiresMfa && ctx.aal !== "aal2") {
    return NextResponse.json({ error: { message: "2FA verification required" } }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: { message: "Invalid JSON body" } }, { status: 400 });
  }

  const parsed = UpdateStaffSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: { message: "Invalid update payload." } },
      { status: 400 }
    );
  }

  const admin = getServiceAdmin();
  if (!admin) {
    return NextResponse.json(
      { error: { message: "SUPABASE_SERVICE_ROLE_KEY is not configured on the server." } },
      { status: 503 }
    );
  }

  const { userId, active, roles, branchId } = parsed.data;

  // Prevent Super Admin from accidentally locking themselves out
  if (userId === ctx.userId && active === false) {
    return NextResponse.json(
      { error: { message: "You cannot disable your own Super Admin account." } },
      { status: 400 }
    );
  }

  if (typeof active === "boolean") {
    const { error } = await admin
      .from("profiles")
      .update({ active })
      .eq("id", userId)
      .eq("kind", "staff");
    if (error) {
      return NextResponse.json({ error: { message: error.message } }, { status: 500 });
    }
  }

  if (roles) {
    if (userId === ctx.userId && !roles.includes("super_admin")) {
      return NextResponse.json(
        { error: { message: "You cannot remove super_admin from your own account." } },
        { status: 400 }
      );
    }
    await admin.from("staff_roles").delete().eq("user_id", userId);
    const { error: insErr } = await admin.from("staff_roles").insert(
      roles.map((role) => ({
        user_id: userId,
        role,
        branch_id: branchId ?? null,
        granted_by: ctx.userId,
      }))
    );
    if (insErr) {
      return NextResponse.json({ error: { message: insErr.message } }, { status: 500 });
    }
  }

  await admin.from("audit_logs").insert({
    actor_id: ctx.userId,
    actor_role: "super_admin",
    action: "staff.update",
    entity: "profiles",
    entity_id: userId,
    after: { active, roles, branchId },
  });

  return NextResponse.json({ ok: true });
}
