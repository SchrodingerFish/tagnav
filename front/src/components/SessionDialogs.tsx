import dynamic from 'next/dynamic';
import { useEffect, useState } from 'react';
import { useAuth } from './AuthProvider';
import { AUTH_EVENTS } from '@/lib/auth';
import { USER_EVENTS } from '@/lib/userEvents';
import type { User } from '@/lib/api';
import type { ConfirmModalDetail } from '@/lib/modal';

const ProfileModal = dynamic(() => import('./ProfileModal').then((m) => m.ProfileModal));
const UserManagementModal = dynamic(() => import('./UserManagementModal').then((m) => m.UserManagementModal));
const GlobalModal = dynamic(() => import('./GlobalModal').then((m) => m.GlobalModal));

type Dialog =
  | { kind: 'profile'; profile: User }
  | { kind: 'users' };

export function SessionDialogs() {
  const { user } = useAuth();
  return user && <DialogHost key={user.id + user.role} user={user} />;
}

// Capture the first event before loading the corresponding dialog chunk.
function DialogHost({ user }: { user: User }) {
  const [dialog, setDialog] = useState<Dialog | null>(null);
  const [confirmation, setConfirmation] = useState<ConfirmModalDetail | null>(null);
  useEffect(() => {
    const openProfile = () => setDialog((prev) => prev ?? { kind: 'profile', profile: user });
    const openUsers = () => {
      if (user.role === 'ADMIN') setDialog((prev) => prev ?? { kind: 'users' });
    };
    const confirm = (event: Event) => {
      const config = (event as CustomEvent<ConfirmModalDetail>).detail;
      setConfirmation((prev) => prev ?? config);
    };
    const reset = () => {
      setDialog(null);
      setConfirmation(null);
    };
    window.addEventListener(USER_EVENTS.openProfile, openProfile);
    window.addEventListener(USER_EVENTS.openAdminUsers, openUsers);
    window.addEventListener('global-modal', confirm);
    window.addEventListener(AUTH_EVENTS.required, reset);
    return () => {
      window.removeEventListener(USER_EVENTS.openProfile, openProfile);
      window.removeEventListener(USER_EVENTS.openAdminUsers, openUsers);
      window.removeEventListener('global-modal', confirm);
      window.removeEventListener(AUTH_EVENTS.required, reset);
    };
  }, [user]);

  const close = () => setDialog((current) => current === dialog ? null : current);
  return (
    <>
      {dialog?.kind === 'profile' && <ProfileModal profile={dialog.profile} onClose={close} />}
      {dialog?.kind === 'users' && <UserManagementModal currentUserId={user.id} onClose={close} />}
      {confirmation && (
        <GlobalModal
          config={confirmation}
          onClose={() => setConfirmation((current) => current === confirmation ? null : current)}
        />
      )}
    </>
  );
}
