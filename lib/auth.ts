import NextAuth, { type DefaultSession } from "next-auth"
import Credentials from "next-auth/providers/credentials"
import bcrypt from "bcryptjs"
import { eq } from "drizzle-orm"
import { db, users } from "@/lib/db"

export type Rol = "owner" | "guest"

declare module "next-auth" {
  interface Session {
    user: {
      id: string
      companyId: string
      rol: Rol
      nombre?: string | null
    } & DefaultSession["user"]
  }
  interface User {
    companyId: string
    rol: Rol
    nombre?: string | null
  }
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  session: { strategy: "jwt" },
  pages: { signIn: "/login" },
  providers: [
    Credentials({
      id: "owner",
      name: "Cuenta",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Contraseña", type: "password" },
      },
      async authorize(credentials) {
        const email = String(credentials?.email ?? "").toLowerCase().trim()
        const password = String(credentials?.password ?? "")
        if (!email || !password) return null

        const [user] = await db.select().from(users).where(eq(users.email, email)).limit(1)
        if (!user) return null

        const ok = await bcrypt.compare(password, user.passwordHash)
        if (!ok) return null

        return {
          id: user.id,
          email: user.email,
          name: user.nombre ?? undefined,
          companyId: user.companyId,
          rol: user.rol,
          nombre: user.nombre,
        }
      },
    }),
    Credentials({
      id: "guest",
      name: "Invitado",
      credentials: {},
      async authorize() {
        return {
          id: "guest-user",
          email: "invitado@presupro.local",
          name: "Invitado",
          companyId: "guest-company",
          rol: "guest" as const,
          nombre: "Invitado",
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id as string
        token.companyId = user.companyId
        token.rol = user.rol
        token.nombre = user.nombre ?? user.name ?? null
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = (token.id as string) ?? ""
      session.user.companyId = (token.companyId as string) ?? ""
      session.user.rol = (token.rol as Rol) ?? "owner"
      session.user.nombre = (token.nombre as string | null) ?? null
      return session
    },
  },
})
