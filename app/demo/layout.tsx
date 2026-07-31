import { auth, signOut } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import { LogOut } from "lucide-react"

async function logoutAction() {
  "use server"
  await signOut({ redirectTo: "/login" })
}

export default async function DemoLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const session = await auth()
  if (!session) redirect("/login")
  if (session.user.rol !== "guest") redirect("/dashboard")

  return (
    <div className="min-h-screen flex flex-col">
      {/* Demo banner */}
      <div className="w-full bg-amber-500/12 text-amber-900 border-b border-amber-400/25 py-2 px-4 text-xs text-center font-medium tracking-wide">
        Modo demo · datos guardados solo en este navegador · caducan a la hora
      </div>

      {/* Header — mismo dark que sidebar principal */}
      <header className="bg-sidebar border-b border-sidebar-border sticky top-0 z-40">
        <div className="mx-auto max-w-5xl px-4 h-13 flex items-center justify-between gap-4">
          <Link href="/demo" className="text-sidebar-foreground font-semibold tracking-tight text-sm">
            Presu<span className="text-sidebar-primary">Pro</span>
            <span className="ml-2 text-sidebar-foreground/40 font-normal text-xs">demo</span>
          </Link>
          <form action={logoutAction}>
            <Button
              type="submit"
              variant="ghost"
              size="sm"
              className="text-sidebar-foreground/50 hover:text-sidebar-foreground hover:bg-sidebar-accent gap-1.5"
            >
              <LogOut className="size-3.5" />
              Salir del demo
            </Button>
          </form>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-6 animate-fade-in">
        {children}
      </main>
    </div>
  )
}
