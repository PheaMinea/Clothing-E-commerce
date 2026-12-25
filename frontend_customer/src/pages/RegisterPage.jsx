import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import {
  ArrowRightIcon,
  ExclamationCircleIcon,
  EyeIcon,
  EyeSlashIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '../context/AuthContext';
import AuthShell from '../components/auth/AuthShell';

const RegisterPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { register: registerUser } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [redirectUrl, setRedirectUrl] = useState('/');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();
  const password = watch('password', '');

  useEffect(() => {
    const state = location.state;
    if (state?.redirect) {
      setRedirectUrl(state.redirect);
      sessionStorage.setItem('redirectAfterRegister', state.redirect);
    } else {
      const savedRedirect = sessionStorage.getItem('redirectAfterLogin');
      if (savedRedirect) {
        setRedirectUrl(savedRedirect);
        sessionStorage.setItem('redirectAfterRegister', savedRedirect);
      }
    }
  }, [location]);

  const onSubmit = async (data) => {
    setIsLoading(true);
    const result = await registerUser({
      email: data.email,
      password: data.password,
      full_name: data.full_name,
    });
    setIsLoading(false);

    if (result.success) {
      const redirect = sessionStorage.getItem('redirectAfterRegister');
      if (redirect) {
        sessionStorage.removeItem('redirectAfterRegister');
        navigate(`/login?redirect=${encodeURIComponent(redirect)}`);
      } else {
        navigate('/login');
      }
    }
  };

  const strengthLevel = password.length === 0 ? 0 : password.length < 6 ? 1 : password.length < 8 ? 2 : 3;
  const strengthLabel = strengthLevel === 1 ? 'A little short' : strengthLevel === 2 ? 'Getting there' : 'Strong password';
  const strengthColor =
    strengthLevel === 1 ? 'bg-red-500' : strengthLevel === 2 ? 'bg-amber-500' : 'bg-sage-500';

  const fieldError = (message) =>
    message ? (
      <p className="field-error" role="alert">
        <ExclamationCircleIcon className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        {message}
      </p>
    ) : null;

  const loginPath =
    redirectUrl !== '/' ? `/login?redirect=${encodeURIComponent(redirectUrl)}` : '/login';

  return (
    <AuthShell
      eyebrow="Join E-Commerce"
      title={
        <>
          Your wardrobe, <span className="font-normal italic text-primary-600">considered.</span>
        </>
      }
      description="Create an account for a faster checkout, a place to keep your details and a bag that waits for you."
      image="https://images.unsplash.com/photo-1617137968427-85924d800a22?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=85"
    >
      {redirectUrl === '/checkout' && (
        <div className="mb-5 rounded-2xl border border-primary-200 bg-primary-50 px-4 py-3.5 text-xs leading-relaxed text-primary-900">
          <span className="font-bold">You're nearly there.</span> Create an account and we'll take
          you to sign in, then straight back to checkout.
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
        <div>
          <label htmlFor="register-name" className="label-text">Full name</label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            className="input-field"
            aria-invalid={!!errors.full_name}
            {...register('full_name', {
              required: 'Please enter your full name',
              minLength: { value: 2, message: 'Your name must be at least 2 characters' },
            })}
          />
          {fieldError(errors.full_name?.message)}
        </div>

        <div>
          <label htmlFor="register-email" className="label-text">Email address</label>
          <input
            id="register-email"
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

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="register-password" className="label-text">Password</label>
            <div className="relative">
              <input
                id="register-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 12 characters"
                className="input-field pr-11"
                aria-invalid={!!errors.password}
                {...register('password', {
                  required: 'Please create a password',
                  minLength: { value: 12, message: 'Use at least 12 characters' },
                })}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400 transition-colors hover:text-ink"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? (
                  <EyeSlashIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldError(errors.password?.message)}
          </div>

          <div>
            <label htmlFor="register-confirm" className="label-text">Confirm password</label>
            <div className="relative">
              <input
                id="register-confirm"
                type={showConfirm ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repeat password"
                className="input-field pr-11"
                aria-invalid={!!errors.confirm_password}
                {...register('confirm_password', {
                  required: 'Please confirm your password',
                  validate: (value) => value === password || 'Those passwords don’t match',
                })}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((visible) => !visible)}
                className="absolute inset-y-0 right-0 flex items-center px-3.5 text-gray-400 transition-colors hover:text-ink"
                aria-label={showConfirm ? 'Hide password confirmation' : 'Show password confirmation'}
              >
                {showConfirm ? (
                  <EyeSlashIcon className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeIcon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
            {fieldError(errors.confirm_password?.message)}
          </div>
        </div>

        {password.length > 0 && (
          <div aria-live="polite">
            <div className="flex gap-1.5">
              {[1, 2, 3].map((level) => (
                <span
                  key={level}
                  className={`h-1.5 flex-1 rounded-full transition-colors ${
                    level <= strengthLevel ? strengthColor : 'bg-gray-200'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] font-medium text-gray-500">{strengthLabel}</p>
          </div>
        )}

        <button type="submit" disabled={isLoading} className="btn-primary mt-2 w-full py-3.5">
          {isLoading ? (
            <>
              <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
              Creating your account…
            </>
          ) : (
            <>
              Create account
              <ArrowRightIcon className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-gray-600">
        Already have an account?{' '}
        <Link
          to={loginPath}
          className="font-bold text-ink underline decoration-primary-400 decoration-2 underline-offset-4 transition-colors hover:text-primary-700"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
};

export default RegisterPage;
