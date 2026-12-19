const OPEN_PROFILE_EVENT = 'tagnav-open-profile';
const OPEN_ADMIN_USERS_EVENT = 'tagnav-open-admin-users';

export const USER_EVENTS = {
  openProfile: OPEN_PROFILE_EVENT,
  openAdminUsers: OPEN_ADMIN_USERS_EVENT,
} as const;

export function openProfileDialog() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_PROFILE_EVENT));
  }
}

export function openAdminUsersDialog() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(OPEN_ADMIN_USERS_EVENT));
  }
}
