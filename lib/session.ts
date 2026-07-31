import { auth } from "@/lib/auth"
import { redirect } from "next/navigation"

export async function requireSession() {
  const session = await auth()
  if (!session) redirect("/login")
  return session
}

export async function requireOwner() {
  const session = await requireSession()
  if (session.user.rol !== "owner") {
    throw new Error("Modo invitado: los cambios solo se guardan en tu navegador")
  }
  return {
    userId: session.user.id,
    companyId: session.user.companyId,
    email: session.user.email,
  }
}

export async function currentCompanyId() {
  const session = await requireSession()
  return session.user.companyId
}
