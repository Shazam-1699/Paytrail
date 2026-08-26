import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';

import { AuthLayout } from '../components/layout/AuthLayout.jsx';
import { Button } from '../components/ui/Button.jsx';
import { Field, Input } from '../components/ui/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (event) => setForm({ ...form, [field]: event.target.value });

  async function submit(event) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    setFieldErrors({});
    try {
      await register(form);
      navigate('/app', { replace: true });
    } catch (err) {
      setFieldErrors(err.fieldErrors ?? {});
      setError(Object.keys(err.fieldErrors ?? {}).length ? null : err.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Start invoicing in minutes"
      subtitle="Free to start — three open invoices, no card required."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-coral-600 hover:text-coral-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-4" noValidate>
        <Field label="Name" error={fieldErrors.name}>
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              autoComplete="name"
              placeholder="Alex Rivera"
              value={form.name}
              onChange={update('name')}
            />
          )}
        </Field>

        <Field label="Email" error={fieldErrors.email}>
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              type="email"
              autoComplete="email"
              placeholder="you@studio.com"
              value={form.email}
              onChange={update('email')}
              required
            />
          )}
        </Field>

        <Field
          label="Password"
          error={fieldErrors.password}
          hint="At least 8 characters."
        >
          {({ id, invalid }) => (
            <Input
              id={id}
              invalid={invalid}
              type="password"
              autoComplete="new-password"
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
          Create account
        </Button>
      </form>
    </AuthLayout>
  );
}
