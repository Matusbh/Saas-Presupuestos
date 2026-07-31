import { auth, signOut } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"

async function logoutAction() {
  "use server"
  await signOut({ redirectTo: "/login" })
}

const nav = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/presupuestos", label: "Presupuestos" },
  { href: "/clientes", label: "Clientes" },
  { href: "/ajustes", label: "Ajustes" },
]

export default async function AppLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")
  if (session.user.rol === "guest") redirect("/demo")

  const isGuest = false as boolean

  return (
    <div className="min-h-screen flex flex-col">
      {isGuest && (
        <div className="w-full bg-amber-500/15 text-amber-950 dark:text-amber-100 border-b border-amber-500/30 py-2 px-4 text-sm text-center">
          Modo demo · datos locales · caducan en 1 hora
        </div>
      )}
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link href="/dashboard" className="font-semibold tracking-tight">
              PresuPro
            </Link>
            <nav className="hidden md:flex items-center gap-1">
              {nav.map((n) => (
                <Link
                  key={n.href}
                  href={n.href}
                  className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-muted transition"
                >
                  {n.label}
                </Link>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:flex items-center gap-2 text-sm text-muted-foreground">
              <span>{session.user.nombre ?? session.user.email}</span>
              {isGuest && <Badge variant="secondary">Invitado</Badge>}
            </div>
            <form action={logoutAction}>
              <Button type="submit" variant="ghost" size="sm">
                Salir
              </Button>
            </form>
          </div>
        </div>
        <nav className="md:hidden flex items-center gap-1 px-4 pb-2 overflow-x-auto">
          {nav.map((n) => (
            <Link
              key={n.href}
              href={n.href}
              className="px-3 py-1.5 text-sm text-muted-foreground hover:text-foreground rounded-md hover:bg-muted whitespace-nowrap"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  )
}
