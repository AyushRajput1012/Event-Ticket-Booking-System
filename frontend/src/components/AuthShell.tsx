import { Ticket } from 'lucide-react';
import type { ReactNode } from 'react';

/** Two-column layout for the login / register pages. */
export function AuthShell({ title, subtitle, children }: { title: string; subtitle: ReactNode; children: ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-2">
      <aside className="relative hidden overflow-hidden bg-ink p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-2">
          <span className="flex size-10 items-center justify-center rounded-xl bg-accent">
            <Ticket className="size-5" aria-hidden />
          </span>
          <span className="font-display text-2xl font-extrabold">Encore</span>
        </div>
        <div className="relative z-10">
          <p className="font-display text-5xl leading-[1.05] font-extrabold">
            Front-row seats,
            <br />
            <span className="text-accent">zero queues.</span>
          </p>
          <p className="mt-4 max-w-sm text-white/70">Concerts, conferences, sports and theatre — find it, book it, done.</p>
        </div>
        <div aria-hidden className="absolute -right-24 -bottom-24 size-96 rounded-full border-[40px] border-accent/20" />
        <div aria-hidden className="absolute top-24 -right-10 h-40 w-72 rotate-12 rounded-3xl border-2 border-dashed border-white/15" />
        <p className="relative z-10 text-xs text-white/40">© Encore</p>
      </aside>

      <section className="flex items-center justify-center px-6 py-12">
        <div className="fade-up w-full max-w-sm">
          <h1 className="text-3xl font-extrabold">{title}</h1>
          <p className="mt-2 mb-8 text-sm text-ink-soft">{subtitle}</p>
          {children}
        </div>
      </section>
    </div>
  );
}
