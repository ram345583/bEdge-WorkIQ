import React, { useState } from 'react';
import { Eye, EyeOff, ArrowRight } from 'lucide-react';
import { apiRequest } from '../lib/api';
import type { AuthUser } from '../types/workiq';

interface LoginViewProps {
  needsSetup: boolean;
  defaultEmail: string;
  onAuthenticated: (token: string, user: AuthUser) => void;
}

export const LoginView: React.FC<LoginViewProps> = ({ needsSetup, defaultEmail, onAuthenticated }) => {
  const [email, setEmail] = useState(defaultEmail);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (needsSetup && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/auth/setup' : '/api/auth/login';
      const data = await apiRequest<{ token: string; user: AuthUser }>(endpoint, null, {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      onAuthenticated(data.token, data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="min-h-screen w-full flex items-center justify-center p-6"
      style={{
        background:
          'radial-gradient(circle at 25% 25%, #2b4528 0%, #1d331f 45%, #112214 100%)',
      }}
    >
      <div className="w-full max-w-[440px] rounded-2xl bg-white shadow-2xl overflow-hidden border border-[#2f452d]/30">
        {/* Card header band */}
        <div className="bg-[#273a27] px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 shrink-0">
            <div className="w-8 h-8 rounded-full border border-white/55 flex items-center justify-center text-white font-bold text-base leading-none">
              b
            </div>
            <div className="text-[17px] font-bold tracking-tight whitespace-nowrap">
              <span className="text-white">bEdge </span>
              <span className="text-[#edd12c]">WorkIQ</span>
            </div>
          </div>
          <span className="text-xs text-white/80 font-medium whitespace-nowrap">
            Workforce management
          </span>
        </div>

        {/* Form body */}
        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <h1 className="text-[22px] font-bold text-[#142014] tracking-tight">
              {needsSetup ? 'Set workspace password' : 'Sign in to WorkIQ'}
            </h1>
            <p className="text-sm text-[#556455] mt-1">
              {needsSetup
                ? 'Claim your initial administrator account to open the workspace.'
                : 'Use your company account to continue.'}
            </p>
          </div>

          {error && (
            <div className="rounded-lg bg-[#fef2f2] border border-[#fecaca] px-3.5 py-2.5 text-xs font-medium text-[#b91c1c]">
              {error}
            </div>
          )}

          <div className="space-y-1.5">
            <label htmlFor="work-email" className="block text-[13px] font-semibold text-[#1e2c1e]">
              Work email
            </label>
            <input
              id="work-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@bedgetechinc.com"
              className="w-full h-11 px-3.5 rounded-lg bg-[#eef3fd] border border-[#cfd9e8] text-sm font-semibold text-[#111c11] focus:outline-none focus:ring-2 focus:ring-[#3a6332] focus:bg-white transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="work-password" className="block text-[13px] font-semibold text-[#1e2c1e]">
              {needsSetup ? 'Create password' : 'Password'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="work-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="flex-1 h-11 px-3.5 rounded-lg bg-[#eef3fd] border border-[#cfd9e8] text-sm font-semibold text-[#111c11] focus:outline-none focus:ring-2 focus:ring-[#3a6332] focus:bg-white transition-colors"
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                onClick={() => setShowPassword((prev) => !prev)}
                className="w-11 h-11 rounded-lg border border-[#d6ddd6] bg-white flex items-center justify-center text-[#364436] hover:bg-[#f5f7f2] transition-colors shrink-0"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {needsSetup && (
            <div className="space-y-1.5">
              <label htmlFor="confirm-password" className="block text-[13px] font-semibold text-[#1e2c1e]">
                Confirm password
              </label>
              <input
                id="confirm-password"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter password"
                className="w-full h-11 px-3.5 rounded-lg bg-[#eef3fd] border border-[#cfd9e8] text-sm font-semibold text-[#111c11] focus:outline-none focus:ring-2 focus:ring-[#3a6332] focus:bg-white transition-colors"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full h-11 rounded-lg bg-[#edd12c] hover:bg-[#e4c61c] active:bg-[#d9bc16] text-[#142014] text-sm font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
          >
            <span>{submitting ? 'Signing in...' : needsSetup ? 'Claim account & sign in' : 'Sign in'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
