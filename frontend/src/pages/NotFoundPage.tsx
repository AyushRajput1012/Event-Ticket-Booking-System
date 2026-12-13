import { Link } from 'react-router';

export function NotFoundPage() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center text-center">
      <p className="font-display text-8xl font-extrabold text-accent">404</p>
      <h1 className="mt-2 text-2xl font-bold">This page left early</h1>
      <p className="mt-1 text-ink-soft">The page you’re looking for doesn’t exist.</p>
      <Link to="/" className="btn-dark mt-6">
        Back to events
      </Link>
    </div>
  );
}
