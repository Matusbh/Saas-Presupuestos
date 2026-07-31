"use server"

import { signIn } from "@/lib/auth"
import { AuthError } from "next-auth"

export async function loginOwner(_prev: unknown, formData: FormData) {
  try {
    await signIn("owner", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    })
    return { error: null }
  } catch (e) {
    if (e instanceof AuthError) {
      return { error: "Credenciales incorrectas" }
    }
    throw e
  }
}

export async function loginGuest() {
  await signIn("guest", { redirectTo: "/demo" })
}
