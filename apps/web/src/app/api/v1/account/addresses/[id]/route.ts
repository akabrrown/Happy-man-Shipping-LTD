import { createServerSupabase } from "@/lib/supabase-server";
import { NextResponse } from "next/server";
import { requireAuthenticatedCustomer } from "@/lib/customer-account";

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const ctx = await requireAuthenticatedCustomer();
  if (!ctx) {
    return NextResponse.json({ error: { code: "unauthorized", message: "Sign in required" } }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = await createServerSupabase();

  const { data: existing } = await supabase
    .from("addresses")
    .select("id")
    .eq("id", id)
    .eq("customer_id", ctx.customer.id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: { code: "not_found", message: "Address not found" } }, { status: 404 });
  }

  const { count } = await supabase
    .from("bookings")
    .select("id", { count: "exact", head: true })
    .eq("pickup_address_id", id);

  if ((count ?? 0) > 0) {
    return NextResponse.json(
      {
        error: {
          code: "address_in_use",
          message: "This address is referenced on an existing booking and cannot be deleted.",
        },
      },
      { status: 409 }
    );
  }

  const { error } = await supabase
    .from("addresses")
    .delete()
    .eq("id", id)
    .eq("customer_id", ctx.customer.id);

  if (error) {
    return NextResponse.json({ error: { code: "db_error", message: "Could not remove address." } }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
