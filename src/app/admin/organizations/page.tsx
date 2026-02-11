import { requireAdmin } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { OrganizationRow } from "@/lib/db/types";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreateOrganizationDialog } from "@/components/admin/organizations/create-organization-dialog";
import { CreateCustomerAccountDialog } from "@/components/admin/organizations/create-customer-account-dialog";
import { CustomerLifecycleDialog } from "@/components/admin/organizations/customer-lifecycle-dialog";
import { DeleteOrganizationDialog } from "@/components/admin/organizations/delete-organization-dialog";
import { UserAssignmentDialog } from "@/components/admin/organizations/user-assignment-dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

type UserRow = {
  id: string;
  org_id: string | null;
  full_name: string | null;
  role: "customer" | "admin";
  is_banned: boolean;
  created_at: string;
};

export default async function AdminOrganizationsPage() {
  await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const { data: orgs } = await supabase
    .from("organizations")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(200);

  const { data: users } = await supabase
    .from("profiles")
    .select("id, org_id, full_name, role, is_banned, created_at")
    .order("created_at", { ascending: false })
    .limit(200);

  const organizationOptions = ((orgs ?? []) as OrganizationRow[]).map((o) => ({
    id: o.id,
    name: o.name,
  }));

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold tracking-tight">
            Organizations
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create organizations and accounts in-app, then assign users to orgs and roles.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <CreateCustomerAccountDialog organizations={organizationOptions} />
          <CreateOrganizationDialog />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Organizations</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Country</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(orgs ?? []).map((o: OrganizationRow) => (
                <TableRow key={o.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {o.id}
                  </TableCell>
                  <TableCell className="font-medium">{o.name}</TableCell>
                  <TableCell>{o.country ?? "-"}</TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(o.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <DeleteOrganizationDialog
                      organization={{ id: o.id, name: o.name }}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Users</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>User ID</TableHead>
                <TableHead>Org ID</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Ban</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(users ?? []).map((u: UserRow) => (
                <TableRow key={u.id}>
                  <TableCell className="text-xs text-muted-foreground">
                    {u.id}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">
                    {u.org_id ?? "-"}
                  </TableCell>
                  <TableCell>{u.full_name ?? "-"}</TableCell>
                  <TableCell className="font-medium">{u.role}</TableCell>
                  <TableCell>
                    {u.is_banned ? (
                      <span className="rounded-md bg-rose-100 px-2 py-1 text-xs font-medium text-rose-900">
                        Banned
                      </span>
                    ) : (
                      <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-medium text-emerald-900">
                        Active
                      </span>
                    )}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {new Date(u.created_at).toLocaleString()}
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <UserAssignmentDialog
                        user={{
                          id: u.id,
                          org_id: u.org_id,
                          full_name: u.full_name,
                          role: u.role,
                        }}
                        organizations={organizationOptions}
                      />
                      <CustomerLifecycleDialog
                        userId={u.id}
                        role={u.role}
                        isBanned={u.is_banned}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
