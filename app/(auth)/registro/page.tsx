import { RegisterForm } from "./register-form"

export default function RegistroPage() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6 bg-muted/30">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-semibold tracking-tight">
            Presu<span className="text-[oklch(0.55_0.14_55)]">Pro</span>
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Crea tu cuenta y empieza a hacer presupuestos
          </p>
        </div>
        <RegisterForm />
      </div>
    </main>
  )
}
