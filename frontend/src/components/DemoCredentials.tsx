import { ShieldCheck } from 'lucide-react';
import { useId } from 'react';

interface DemoCredentialsProps {
  onUse: (credentials: { email: string; password: string }) => void;
}

/**
 * Shows a demo admin login (e.g. for reviewers) when VITE_DEMO_ADMIN_EMAIL and
 * VITE_DEMO_ADMIN_PASSWORD are set. Renders nothing otherwise.
 */
export function DemoCredentials({ onUse }: DemoCredentialsProps) {
  const titleId = useId();
  const email = import.meta.env.VITE_DEMO_ADMIN_EMAIL;
  const password = import.meta.env.VITE_DEMO_ADMIN_PASSWORD;

  if (!email || !password) return null;

  return (
    <section aria-labelledby={titleId} className="mb-6 rounded-2xl border border-dashed border-accent/40 bg-accent-soft p-4">
      <h2 id={titleId} className="flex items-center gap-2 font-sans text-sm font-bold text-ink">
        <ShieldCheck className="size-4 text-accent" aria-hidden />
        Demo admin account
      </h2>
      <p className="mt-1 text-xs text-ink-soft">Use this to try the admin features (create, edit and delete events, add seats).</p>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
        <dt className="text-ink-soft">Email</dt>
        <dd className="font-mono font-medium break-all">{email}</dd>
        <dt className="text-ink-soft">Password</dt>
        <dd className="font-mono font-medium break-all">{password}</dd>
      </dl>
      <button type="button" className="btn-dark mt-3 w-full py-2" onClick={() => onUse({ email, password })}>
        Fill in admin login
      </button>
    </section>
  );
}
