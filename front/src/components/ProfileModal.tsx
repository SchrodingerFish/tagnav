'use client';

import { useAuth } from '@/components/AuthProvider';
import { FormModal } from '@/components/FormModal';
import type { User } from '@/lib/api';
import { AUTH_EVENTS } from '@/lib/auth';
import { USER_EVENTS } from '@/lib/userEvents';
import toast from 'react-hot-toast';
import { useEffect, useId, useState } from 'react';
import { useTranslation } from 'react-i18next';

const inputClass =
  'w-full px-4 py-2.5 bg-[var(--secondary)] rounded-xl focus:ring-2 focus:ring-[var(--primary)] outline-none text-[var(--foreground)] placeholder-[var(--muted)] transition-all';
const labelClass = 'block text-sm font-medium mb-1.5 text-[var(--foreground)]';

export function ProfileModal() {
  const { user, updateProfile } = useAuth();
  const [profile, setProfile] = useState<User | null>(null);
  const [missingPassword, setMissingPassword] = useState(false);
  const id = useId();
  const { t } = useTranslation();

  useEffect(() => {
    const handleOpen = () => {
      if (!user || profile) return;
      setMissingPassword(false);
      setProfile(user);
    };
    const handleAuthRequired = () => setProfile(null);
    window.addEventListener(USER_EVENTS.openProfile, handleOpen);
    window.addEventListener(AUTH_EVENTS.required, handleAuthRequired);
    return () => {
      window.removeEventListener(USER_EVENTS.openProfile, handleOpen);
      window.removeEventListener(AUTH_EVENTS.required, handleAuthRequired);
    };
  }, [user, profile]);

  const handleSubmit = async (data: FormData) => {
    const newPassword = String(data.get('newPassword'));
    const currentPassword = String(data.get('currentPassword'));
    if (newPassword && !currentPassword) {
      setMissingPassword(true);
      return;
    }
    await updateProfile({
      username: String(data.get('username')).trim(),
      email: String(data.get('email')).trim() || undefined,
      phone: String(data.get('phone')).trim() || undefined,
      currentPassword: newPassword ? currentPassword : undefined,
      newPassword: newPassword || undefined,
    });
    toast.success(t('profile.saved'));
    setProfile(null);
  };

  return (
    <FormModal
      isOpen={profile !== null && profile.id === user?.id}
      title={t('profile.title')}
      submitLabel={t('profile.save')}
      submittingLabel={t('profile.saving')}
      onClose={() => setProfile(null)}
      onSubmit={handleSubmit}
    >
      <div>
        <label htmlFor={id + '-username'} className={labelClass}>{t('profile.username')}</label>
        <input
          type="text"
          required
          data-initial-focus
          minLength={3}
          maxLength={30}
          pattern="[A-Za-z0-9_]{3,30}"
          id={id + '-username'}
          name="username"
          defaultValue={profile?.username ?? ''}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={id + '-email'} className={labelClass}>{t('profile.email')}</label>
        <input
          type="email"
          maxLength={255}
          id={id + '-email'}
          name="email"
          defaultValue={profile?.email ?? ''}
          placeholder={t('profile.emailPlaceholder')}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={id + '-phone'} className={labelClass}>{t('profile.phone')}</label>
        <input
          type="tel"
          maxLength={20}
          id={id + '-phone'}
          name="phone"
          defaultValue={profile?.phone ?? ''}
          placeholder={t('profile.phonePlaceholder')}
          className={inputClass}
        />
      </div>
      <div className="pt-1 border-t border-[var(--border-color)]">
        <label htmlFor={id + '-newPassword'} className={labelClass}>{t('profile.newPassword')}</label>
        <input
          type="password"
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          id={id + '-newPassword'}
          name="newPassword"
          onChange={() => setMissingPassword(false)}
          placeholder={t('profile.newPasswordPlaceholder')}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor={id + '-currentPassword'} className={labelClass}>{t('profile.currentPassword')}</label>
        <input
          type="password"
          maxLength={72}
          autoComplete="current-password"
          id={id + '-currentPassword'}
          name="currentPassword"
          onChange={() => setMissingPassword(false)}
          placeholder={t('profile.currentPasswordPlaceholder')}
          className={inputClass}
        />
      </div>
      {missingPassword && (
        <p role="alert" className="text-sm text-red-500">
          {t('profile.currentPasswordRequired')}
        </p>
      )}
    </FormModal>
  );
}
