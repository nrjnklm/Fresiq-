import { redirect } from "next/navigation";
import { isAdmin, supabaseAdmin } from "@/lib/supabase/server";
import { StoreManager } from "@/components/admin/store-manager";

interface StoreRow {
  id: number;
  name: string;
  type: string;
  prep_minutes: number;
  stress_level: number;
  is_disrupted: boolean;
  is_active: boolean;
  created_at: string;
}

export default async function AdminPage() {
  if (!(await isAdmin())) redirect("/login?next=/admin");

  const sb = supabaseAdmin();
  const { data, error } = await sb
    .from("stores")
    .select("id,name,type,prep_minutes,stress_level,is_disrupted,is_active,created_at")
    .order("name");

  if (error) {
    console.error(error);
    return (
      <div className="mx-auto max-w-2xl py-20 text-center text-red-900">
        Could not load stores. {error.message}
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <h1 className="text-2xl font-bold text-ink">Store management</h1>
      <p className="text-sm text-text-muted">
        Manage stores and their delivery coverage. Deactivating a store removes it from
        delivery coverage without deleting order history.
      </p>
      <StoreManager stores={(data ?? []) as StoreRow[]} />
    </div>
  );
}
