import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import { SidebarProvider, SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { AppSidebar } from "@/components/app-sidebar";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";

// No existe aún un rol "supplier" en profiles.role ni una tabla de proveedores.
// Mientras tanto solo la plataforma (super_admin) puede ver esta sección.
// Cuando haya rol real de proveedor, se agrega aquí.
const ALLOWED_ROLES = new Set(["super_admin"]);

const claim = (value: unknown): string | null =>
  typeof value === "string" && value.length > 0 ? value : null;

export default async function SupplierLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const supabase = await createClient();

  // getUser() valida el token con Supabase Auth; no confiamos en la cookie sola.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect(`/${locale}/login`);

  // Mismo criterio que workshop/layout: primero el claim; si no hay, profiles.role.
  let role = claim(user.app_metadata?.role);
  if (!role) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();
    role = claim(profile?.role);
  }

  if (!role || !ALLOWED_ROLES.has(role)) {
    redirect(`/${locale}/login?error=unauthorized`);
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="h-4" />
          <Badge variant="secondary" className="text-[10px]">
            Supplier
          </Badge>
        </header>
        <main className="flex-1 overflow-auto p-6">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}