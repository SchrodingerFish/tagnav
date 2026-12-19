'use client';

import { useAuth } from '@/components/AuthProvider';
import { KeyRound } from 'lucide-react';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

const inputClass =
  'w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all';

export function AuthScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const { login, register } = useAuth();
  const { t } = useTranslation();

  const switchMode = (nextMode: 'login' | 'register') => {
    setMode(nextMode);
    setPassword('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (mode === 'login') {
        await login({ username: username.trim(), password });
      } else {
        await register({
          username: username.trim(),
          password,
          email: email.trim() || undefined,
          phone: phone.trim() || undefined,
        });
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen pt-24 pb-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md mx-auto">
        <div className="bg-[var(--card-bg)] border border-[var(--border-color)] rounded-2xl shadow-xl p-6 sm:p-8">
          <div className="text-center mb-6">
            <div className="w-12 h-12 mx-auto mb-3 rounded-2xl bg-[var(--foreground)] text-[var(--background)] flex items-center justify-center">
              <KeyRound className="w-6 h-6" />
            </div>
            <h1 className="text-2xl font-semibold text-[var(--foreground)]">
              {mode === 'login' ? t('auth.loginTitle') : t('auth.registerTitle')}
            </h1>
            <p className="text-sm text-[var(--muted)] mt-1">
              {mode === 'login' ? t('auth.loginSubtitle') : t('auth.registerSubtitle')}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[var(--secondary)] mb-6">
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'login'
                  ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm'
                  : 'text-[var(--muted)]'
              }`}
            >
              {t('auth.loginTab')}
            </button>
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`py-2 rounded-lg text-sm font-medium transition-all ${
                mode === 'register'
                  ? 'bg-[var(--card-bg)] text-[var(--foreground)] shadow-sm'
                  : 'text-[var(--muted)]'
              }`}
            >
              {t('auth.registerTab')}
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                {t('auth.username')}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                pattern="[A-Za-z0-9_]{3,30}"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={t('auth.usernamePlaceholder')}
                className={inputClass}
              />
            </div>

            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                    {t('auth.email')}
                  </label>
                  <input
                    type="email"
                    maxLength={255}
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder={t('auth.emailPlaceholder')}
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                    {t('auth.phone')}
                  </label>
                  <input
                    type="tel"
                    maxLength={20}
                    autoComplete="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={t('auth.phonePlaceholder')}
                    className={inputClass}
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-medium mb-1.5 text-[var(--foreground)]">
                {t('auth.password')}
              </label>
              <input
                type="password"
                required
                minLength={8}
                maxLength={72}
                autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={t('auth.passwordPlaceholder')}
                className={inputClass}
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full btn-primary py-3 mt-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
            >
              {loading
                ? t('auth.submitting')
                : mode === 'login'
                  ? t('auth.loginSubmit')
                  : t('auth.registerSubmit')}
            </button>
          </form>

          {mode === 'register' && (
            <p className="text-xs text-[var(--muted)] text-center mt-4">
              {t('auth.firstUserHint')}
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
