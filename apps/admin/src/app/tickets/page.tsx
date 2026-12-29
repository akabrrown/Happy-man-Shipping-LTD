import { createAdminServerSupabase, getStaffContext } from "@/lib/admin-auth";
import { redirect } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { TicketDeskManager, type AdminTicketRow } from "@/components/TicketDeskManager";

export default async function AdminTicketsPage() {
  const ctx = await getStaffContext();
  if (!ctx) redirect("/login");
  if (ctx.requiresMfa && ctx.aal !== "aal2") redirect("/mfa");

  const supabase = await createAdminServerSupabase();
  const { data: tickets } = await supabase
    .from("tickets")
    .select("id, ref, category, status, created_at, ticket_messages(id, author_kind, body, created_at)")
    .order("created_at", { ascending: false })
    .limit(50);

  return (
    <AdminShell staffName={ctx.fullName} roles={ctx.roles}>
      <TicketDeskManager initialTickets={(tickets ?? []) as AdminTicketRow[]} />
    </AdminShell>
  );
}
