import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import {
  ArrowRightIcon,
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState('/');
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ defaultValues: { remember_me: true } });

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const redirectParam = params.get('redirect');

    if (redirectParam) {
      setRedirectUrl(redirectParam);
      sessionStorage.setItem('redirectAfterLogin', redirectParam);
    } else {
      const savedRedirect = sessionStorage.getItem('redirectAfterLogin');
      if (savedRedirect) setRedirectUrl(savedRedirect);
    }
  }, [location]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    const result = await login(data.email, data.password, data.remember_me);
    setIsLoading(false);

    if (result.success) {
      const redirectAfterLogin = sessionStorage.getItem('redirectAfterLogin');
      if (redirectAfterLogin) {
        sessionStorage.removeItem('redirectAfterLogin');
        navigate(redirectAfterLogin);
      } else {
        navigate('/');
      }
    }
  };

  const fieldError = (message) =>
    message ? (
      <p className="field-error" role="alert">
        <ExclamationCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {message}
      </p>
    ) : null;

  return (
    <AuthShell
      eyebrow="Welcome back"
      title={
        <>
          Good to see you <span className="font-normal italic text-primary-600">again.</span>
        </>
      }
      description="Sign in to revisit your bag, check your orders and pick up where you left off."
      image="https://images.unsplash.com/photo-1483985988355-763728e1935b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=85"
    >
      {redirectUrl === '/checkout' && (
        <div className="mb-5 rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3.5 text-xs leading-relaxed text-primary-900">
          <span className="font-bold">One quick step first.</span> Sign in and we'll take you straight
          back to checkout to finish your order.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
        <div>
          <label htmlFor="login-email" className="label-text">Email address</label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            className="input-field"
            aria-invalid={!!errors.email}
            {...register('email', {
              required: 'Please enter your email address',
              pattern: {
                value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                message: 'That email address doesn’t look quite right',
              },
            })}
          />
          {fieldError(errors.email?.message)}
        </div>

        <div>
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="login-password" className="label-text !mb-0">Password</label>
            <button
              type="button"
              onClick={() => toast('Password reset is not configured. Contact the store for help.', { icon: 'ℹ️' })}
              className="text-[11px] font-semibold text-primary-700 underline-offset-4 transition-colors hover:text-primary-900 hover:underline"
            >
              Forgot password?
            </button>
          </div>
          <div className="relative">
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Your password"
              className="input-field pr-12"
              aria-invalid={!!errors.password}
              {...register('password', {
                required: 'Please enter your password',
                minLength: {
                  value: 6,
                  message: 'Your password must be at least 6 characters',
                },
              })}
            />
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              className="absolute inset-y-0 right-0 flex items-center px-4 text-gray-400 transition-colors hover:text-ink"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? (
                <EyeSlashIcon className="h-5 w-5" aria-hidden="true" />
              ) : (
                <EyeIcon className="h-5 w-5" aria-hidden="true" />
              )}
            </button>
          </div>
          {fieldError(errors.password?.message)}
        </div>

        <label className="flex items-center gap-2 text-xs font-medium text-gray-600"><input type="checkbox" className="rounded border-gray-300 accent-primary-600" {...register('remember_me')} />Remember me on this device</label>

        <button type="submit" disabled={isLoading} className="btn-primary w-full py-3.5">
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Signing in…
            </>
          ) : (
            <>
              Sign in
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        New to E-Commerce?{' '}
        <Link
          to="/register"
          state={{ redirect: redirectUrl }}
          className="font-bold text-ink underline decoration-primary-400 decoration-2 underline-offset-4 transition-colors hover:text-primary-700"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
};

export default LoginPage;
