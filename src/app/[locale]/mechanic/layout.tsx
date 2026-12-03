import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";

export default async function MechanicLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect(`/${locale}/login`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  const isSuperAdmin = profile?.role === "super_admin";

  // Un técnico real tiene profiles.role = 'workshop' y su puesto vive en workshop_staff.
  // La política "staff ve su fila" deja que cada quien lea la suya.
  let isTechnician = false;
  if (!isSuperAdmin) {
    const { data: staffRows } = await supabase
      .from("workshop_staff")
      .select("id")
      .eq("user_id", user.id)
      .eq("role", "technician")
      .eq("is_active", true)
      .limit(1);
    isTechnician = (staffRows?.length ?? 0) > 0;
  }

  if (!isSuperAdmin && !isTechnician) {
    redirect(`/${locale}/login?error=unauthorized`);
  }

  return (
    <SidebarProvider>
      <AppSidebar locale={locale} />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4" />
          <span className="text-sm font-medium text-muted-foreground">Mechanic</span>
        </header>
        <main className="flex-1 overflow-auto p-6">{children}</main>
      </SidebarInset>
    </SidebarProvider>
  );
}