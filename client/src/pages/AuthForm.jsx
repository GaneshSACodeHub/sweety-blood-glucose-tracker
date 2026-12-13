import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { parseApiError } from '../api/http';
import { validateAuthForm } from '../utils/validation';
import FormField from '../components/FormField';
import Alert from '../components/Alert';
import Logo from '../components/Logo';

/** Shared log-in / sign-up form. */
export default function AuthForm({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const update = (field) => (e) => {
    setForm((f) => ({ ...f, [field]: e.target.value }));
    setErrors((errs) => ({ ...errs, [field]: undefined }));
  };

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validateAuthForm(form, mode);
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);

    setSubmitting(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate(location.state?.from?.pathname || '/readings', { replace: true });
    } catch (err) {
      const { message, fields } = parseApiError(err);
      if (Object.keys(fields).length > 0 && err.response?.status === 400) setErrors(fields);
      else setFormError(message);
      setSubmitting(false);
    }
    return undefined;
  }

  return (
    <div className="auth-page">
      <div className="auth-panel">
        <div className="auth-brand">
          <Logo size={36} />
          <span>Sweety</span>
        </div>
        <h1>{isRegister ? 'Create your account' : 'Welcome back'}</h1>
        <p className="muted">
          {isRegister
            ? 'Log up to four glucose readings a day and see how each month is going.'
            : 'Log in to record today’s readings and view your reports.'}
        </p>

        <form onSubmit={handleSubmit} noValidate className="auth-form">
          <Alert onClose={() => setFormError('')}>{formError}</Alert>

          {isRegister && (
            <FormField id="name" label="Full name" error={errors.name}>
              {(a11y) => <input autoComplete="name" value={form.name} onChange={update('name')} {...a11y} />}
            </FormField>
          )}
          <FormField id="email" label="Email" error={errors.email}>
            {(a11y) => <input type="email" autoComplete="email" value={form.email} onChange={update('email')} {...a11y} />}
          </FormField>
          <FormField
            id="password"
            label="Password"
            error={errors.password}
            hint={isRegister ? 'At least 8 characters, with a letter and a number' : undefined}
          >
            {(a11y) => (
              <input
                type="password"
                autoComplete={isRegister ? 'new-password' : 'current-password'}
                value={form.password}
                onChange={update('password')}
                {...a11y}
              />
            )}
          </FormField>

          <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
            {submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? 'Already have an account? ' : 'New to Sweety? '}
          <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Log in' : 'Create an account'}</Link>
        </p>
        {!isRegister && (
          <p className="demo-hint">Demo account: <code>demo@sweety.app</code> / <code>Demo@1234</code></p>
        )}
      </div>
    </div>
  );
}
