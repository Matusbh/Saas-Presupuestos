import { auth, signOut } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { SidebarNav, MobileNav } from "@/components/sidebar-nav"
import { LogOut } from "lucide-react"

async function logoutAction() {
  "use server"
  await signOut({ redirectTo: "/login" })
}

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")
  if (session.user.rol === "guest") redirect("/demo")

  const nombre = session.user.nombre ?? session.user.email ?? "Usuario"

  return (
    <div className="flex min-h-screen">
      {/* Sidebar — desktop */}
      <aside className="hidden md:flex flex-col w-56 shrink-0 bg-sidebar border-r border-sidebar-border">
        {/* Logo */}
        <div className="h-14 flex items-center px-6 border-b border-sidebar-border">
          <Link href="/dashboard" className="text-sidebar-foreground font-semibold tracking-tight text-base">
            Presu<span className="text-sidebar-primary">Pro</span>
          </Link>
        </div>

        {/* Nav */}
        <div className="flex-1 py-4 overflow-y-auto">
          <SidebarNav />
        </div>

        {/* User + logout */}
        <div className="border-t border-sidebar-border p-3">
          <div className="flex items-center gap-2.5 px-3 py-2 rounded-md">
            <div className="size-7 rounded-full bg-sidebar-accent flex items-center justify-center text-sidebar-primary text-xs font-semibold shrink-0">
              {nombre.charAt(0).toUpperCase()}
            </div>
            <span className="text-sidebar-foreground/80 text-xs truncate flex-1">{nombre}</span>
            <form action={logoutAction}>
              <button
                type="submit"
                title="Cerrar sesión"
                className="text-sidebar-foreground/40 hover:text-sidebar-foreground transition-colors cursor-pointer"
              >
                <LogOut className="size-3.5" />
              </button>
            </form>
          </div>
        </div>
      </aside>

      {/* Main area */}
      <div className="flex flex-col flex-1 min-w-0">
        {/* Mobile top bar */}
        <header className="md:hidden sticky top-0 z-40 bg-sidebar border-b border-sidebar-border">
          <div className="h-12 flex items-center justify-between px-4">
            <Link href="/dashboard" className="text-sidebar-foreground font-semibold tracking-tight text-sm">
              Presu<span className="text-sidebar-primary">Pro</span>
            </Link>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm" className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent">
                <LogOut className="size-4" />
              </Button>
            </form>
          </div>
          <div className="px-3 pb-2">
            <MobileNav />
          </div>
        </header>

        {/* Page content */}
        <main className="flex-1 p-6 lg:p-8 animate-fade-in">
          {children}
        </main>
      </div>
    </div>
  )
}
