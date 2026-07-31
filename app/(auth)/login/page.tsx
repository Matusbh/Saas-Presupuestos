import { LoginForm } from "./login-form"

export default function LoginPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Presu<span className="text-[oklch(0.55_0.14_55)]">Pro</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Presupuestos de obra sin fricción
          </p>
        </div>
        <LoginForm />
      </div>
    </main>
  )
}
