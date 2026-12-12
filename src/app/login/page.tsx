import { LoginForm } from '@/features/auth';

export default function LoginPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-5">
      <p className="text-xs font-medium tracking-wide text-ink-3">NES</p>
      <h1 className="mt-1 text-xl font-semibold">Entra en tu Núcleo</h1>
      <p className="mb-6 mt-1 text-sm text-ink-2">Sin contraseña: te mando un enlace al email.</p>
      <LoginForm />
    </main>
  );
}
