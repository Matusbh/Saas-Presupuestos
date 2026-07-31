"use server"

import { db } from "@/lib/db"
import { companies, settings, users } from "@/lib/db/schema"
import { eq } from "drizzle-orm"
import bcrypt from "bcryptjs"
import { signIn } from "@/lib/auth"
import { AuthError } from "next-auth"
import { isRedirectError } from "next/dist/client/components/redirect-error"

export async function registrar(_prev: unknown, formData: FormData) {
  const nombreEmpresa = (formData.get("nombreEmpresa") as string)?.trim()
  const nombre = (formData.get("nombre") as string)?.trim()
  const email = (formData.get("email") as string)?.trim().toLowerCase()
  const password = formData.get("password") as string
  const confirmPassword = formData.get("confirmPassword") as string

  if (!nombreEmpresa) return { error: "El nombre de empresa es obligatorio" }
  if (!email) return { error: "El email es obligatorio" }
  if (!password || password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres" }
  if (password !== confirmPassword) return { error: "Las contraseñas no coinciden" }

  try {
    const existing = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
    if (existing.length > 0) return { error: "Ya existe una cuenta con ese email" }

    const passwordHash = await bcrypt.hash(password, 10)

    const [company] = await db.insert(companies).values({ nombre: nombreEmpresa }).returning()

    await db.insert(settings).values({ companyId: company.id })

    await db.insert(users).values({
      companyId: company.id,
      email,
      passwordHash,
      nombre: nombre || null,
      rol: "owner",
    })
  } catch (e) {
    console.error("[registro] error DB:", e)
    return { error: "Error al crear la cuenta. Inténtalo de nuevo." }
  }

  try {
    await signIn("owner", { email, password, redirectTo: "/dashboard" })
  } catch (e) {
    if (isRedirectError(e)) throw e
    if (e instanceof AuthError) return { error: "Cuenta creada. Inicia sesión manualmente." }
    console.error("[registro] error signIn:", e)
    return { error: "Cuenta creada pero error al entrar. Ve a inicio de sesión." }
  }

  return { error: null }
}
