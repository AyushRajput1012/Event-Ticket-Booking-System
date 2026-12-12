import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { AuthShell } from '../components/AuthShell';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../lib/apiClient';

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (key: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [key]: e.target.value }));

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (form.password.length < 8) return setFieldError('Password must be at least 8 characters');
    if (form.password !== form.confirm) return setFieldError('Passwords do not match');
    setFieldError(null);

    setSubmitting(true);
    try {
      await register({ name: form.name, email: form.email, password: form.password });
      navigate('/', { replace: true });
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        <>
          Already have one?{' '}
          <Link to="/login" className="font-semibold text-accent hover:underline">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="register-name" className="field-label">
            Name
          </label>
          <input id="register-name" autoComplete="name" required className="input" value={form.name} onChange={update('name')} />
        </div>
        <div>
          <label htmlFor="register-email" className="field-label">
            Email
          </label>
          <input id="register-email" type="email" autoComplete="email" required className="input" value={form.email} onChange={update('email')} />
        </div>
        <div>
          <label htmlFor="register-password" className="field-label">
            Password
          </label>
          <input id="register-password" type="password" autoComplete="new-password" required className="input" value={form.password} onChange={update('password')} />
          <p className="mt-1 text-xs text-ink-soft">Use 8 or more characters.</p>
        </div>
        <div>
          <label htmlFor="register-confirm" className="field-label">
            Confirm password
          </label>
          <input id="register-confirm" type="password" autoComplete="new-password" required className="input" value={form.confirm} onChange={update('confirm')} />
        </div>
        {fieldError && <p className="field-error">{fieldError}</p>}
        {error && (
          <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-sm text-red-700">
            {error}
          </p>
        )}
        <button type="submit" className="btn-primary w-full py-3" disabled={submitting}>
          {submitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}
