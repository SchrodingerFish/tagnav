'use client';

import { useAuth } from '@/components/AuthProvider';
import { AUTH_EVENTS } from '@/lib/auth';
import { useEscapeKey, useFocusTrap } from '@/lib/hooks';
import { USER_EVENTS } from '@/lib/userEvents';
import { AnimatePresence, motion } from 'framer-motion';
import { X } from 'lucide-react';
import toast from 'react-hot-toast';
import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

const inputClass =
  'w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all';
const labelClass = 'block text-sm font-medium mb-1.5 text-[var(--foreground)]';

export function ProfileModal() {
  const { user, updateProfile } = useAuth();
  const [isOpen, setIsOpen] = useState(false);
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dialogRef = useRef<HTMLDivElement>(null);
  const { t } = useTranslation();

  useEffect(() => {
    const handleOpen = () => {
      if (!user) return;
      setUsername(user.username);
      setEmail(user.email || '');
      setPhone(user.phone || '');
      setCurrentPassword('');
      setNewPassword('');
      setError('');
      setIsOpen(true);
    };
    window.addEventListener(USER_EVENTS.openProfile, handleOpen);
    return () => window.removeEventListener(USER_EVENTS.openProfile, handleOpen);
  }, [user]);

  const handleClose = () => {
    setIsOpen(false);
    setError('');
  };

  useEscapeKey(isOpen, handleClose);
  useFocusTrap(isOpen, dialogRef);

  useEffect(() => {
    const handleAuthRequired = () => setIsOpen(false);
    window.addEventListener(AUTH_EVENTS.required, handleAuthRequired);
    return () => window.removeEventListener(AUTH_EVENTS.required, handleAuthRequired);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword && !currentPassword) {
      setError(t('profile.currentPasswordRequired'));
      return;
    }
    setLoading(true);
    try {
      await updateProfile({
        username: username.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      toast.success(t('profile.saved'));
      handleClose();
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
          onClick={handleClose}
        >
          <motion.div
            ref={dialogRef}
            className="bg-[var(--card-bg)] w-full max-w-md rounded-2xl shadow-2xl p-6 border border-[var(--border-color)] max-h-[90vh] overflow-y-auto"
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ duration: 0.18, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-labelledby="profile-modal-title"
          >
            <div className="flex items-center justify-between mb-5">
              <h2 id="profile-modal-title" className="text-xl font-semibold text-[var(--foreground)]">
                {t('profile.title')}
              </h2>
              <button
                onClick={handleClose}
                aria-label={t('common.close')}
                className="p-2 hover:bg-[var(--secondary)] rounded-full text-[var(--muted)] hover:text-[var(--foreground)] transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className={labelClass}>{t('profile.username')}</label>
                <input
                  type="text"
                  required
                  data-initial-focus
                  minLength={3}
                  maxLength={30}
                  pattern="[A-Za-z0-9_]{3,30}"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('profile.email')}</label>
                <input
                  type="email"
                  maxLength={255}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t('profile.emailPlaceholder')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('profile.phone')}</label>
                <input
                  type="tel"
                  maxLength={20}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder={t('profile.phonePlaceholder')}
                  className={inputClass}
                />
              </div>
              <div className="pt-1 border-t border-[var(--border-color)]">
                <label className={labelClass}>{t('profile.newPassword')}</label>
                <input
                  type="password"
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={t('profile.newPasswordPlaceholder')}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>{t('profile.currentPassword')}</label>
                <input
                  type="password"
                  maxLength={72}
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder={t('profile.currentPasswordPlaceholder')}
                  className={inputClass}
                />
              </div>
              {error && (
                <p role="alert" className="text-sm text-red-500">
                  {error}
                </p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-primary py-3 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-blue-500/20"
              >
                {loading ? t('profile.saving') : t('profile.save')}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
