import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';

import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const DEMO = { email: 'demo@paytrail.app', password: 'demopassword123' };

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function submit(event, credentials = form) {
    event?.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login(credentials);
      navigate(location.state?.from?.pathname || '/app', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in to pick up where your invoices left off."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-medium text-coral-600 hover:text-coral-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Email">
          {({ id }) => (
            <Input
              id={id}
              type="email"
              autoComplete="email"
              placeholder="you@studio.com"
              value={form.email}
              onChange={update('email')}
              required
            />
          )}
        </Field>

        <Field label="Password">
          {({ id }) => (
            <Input
              id={id}
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={form.password}
              onChange={update('password')}
              required
            />
          )}
        </Field>

        {error && (
          <p
            role="alert"
            className="rounded-lg bg-coral-50 px-3 py-2 text-sm font-medium text-coral-700"
          >
            {error}
          </p>
        )}

        <Button type="submit" size="lg" loading={submitting} className="w-full">
          Sign in
        </Button>
      </form>

      <div className="mt-6 rounded-lg border border-dashed border-ink-200 bg-white p-4">
        <p className="text-xs font-semibold tracking-wide text-ink-500 uppercase">Reviewing this?</p>
        <p className="mt-1 text-sm text-ink-600">
          Use the demo account to explore a workspace that already has clients and invoices.
        </p>
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={(event) => submit(event, DEMO)}
          loading={submitting}
        >
          Sign in as demo user
        </Button>
      </div>
    </AuthLayout>
  );
}
