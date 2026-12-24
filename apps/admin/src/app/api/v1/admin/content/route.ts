import { NextResponse } from "next/server";
import { getServiceClient } from "@hms/database";
import { getStaffContext, hasAnyRole } from "@/lib/admin-auth";

export async function POST(req: Request) {
  const ctx = await getStaffContext();
  if (!ctx || !hasAnyRole(ctx, ["super_admin", "ops_manager", "support"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Not permitted" } }, { status: 403 });
  }

  const body = (await req.json().catch(() => null)) as {
    action?: "submit" | "approve" | "return";
    contentId?: string;
    comment?: string;
  } | null;

  if (!body?.contentId || !body.action) {
    return NextResponse.json({ error: { code: "validation_failed", message: "Missing parameters" } }, { status: 400 });
  }

  const supabase = getServiceClient();

  if (body.action === "submit") {
    await supabase
      .from("content_items")
      .update({ status: "submitted", submitted_by: ctx.userId })
      .eq("id", body.contentId);
    return NextResponse.json({ ok: true });
  }

  if (!hasAnyRole(ctx, ["super_admin", "ops_manager"])) {
    return NextResponse.json({ error: { code: "forbidden", message: "Only Manager or Super Admin can approve content" } }, { status: 403 });
  }

  if (body.action === "approve") {
    const { data: item } = await supabase
      .from("content_items")
      .select("draft")
      .eq("id", body.contentId)
      .single();
    await supabase
      .from("content_items")
      .update({
        status: "published",
        published: item?.draft ?? {},
        approved_by: ctx.userId,
        published_at: new Date().toISOString(),
      })
      .eq("id", body.contentId);
  } else {
    await supabase
      .from("content_items")
      .update({ status: "returned", review_comment: body.comment ?? "Needs revision" })
      .eq("id", body.contentId);
  }

  return NextResponse.json({ ok: true });
}
