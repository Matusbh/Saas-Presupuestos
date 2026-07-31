import { auth, signOut } from "@/lib/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"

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
      <div className="w-full bg-amber-500/15 text-amber-950 dark:text-amber-100 border-b border-amber-500/30 py-2 px-4 text-sm text-center">
        Modo demo · datos guardados solo en este navegador · caducan a la hora
      </div>
      <header className="border-b bg-background sticky top-0 z-40">
        <div className="mx-auto max-w-6xl px-4 h-14 flex items-center justify-between gap-4">
          <Link href="/demo" className="font-semibold tracking-tight">
            PresuPro <span className="text-muted-foreground font-normal">· demo</span>
          </Link>
          <form action={logoutAction}>
            <Button type="submit" variant="ghost" size="sm">
              Salir del demo
            </Button>
          </form>
        </div>
      </header>
      <main className="flex-1 mx-auto w-full max-w-6xl px-4 py-6">{children}</main>
    </div>
  )
}
