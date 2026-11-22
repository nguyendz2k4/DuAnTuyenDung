import type { SavedAccount } from "./AuthContext";

export const STORAGE_KEYS = {
  TOKEN: "token",
  USER_ID: "userId",
  ROLE: "role",
  EMAIL: "email",
  FULL_NAME: "fullName",
  AVATAR: "avatar",
  IS_PROFILE_COMPLETED: "isProfileCompleted",
  EMPLOYER_APPROVAL_STATUS: "employerApprovalStatus",
} as const;

export const TAB_LOGGED_OUT_KEY = "tab_logged_out";
export const SAVED_ACCOUNTS_KEY = "topjob_saved_accounts";

export const getAuthToken = (): string | null =>
  typeof window === "undefined" ? null : sessionStorage.getItem(STORAGE_KEYS.TOKEN);

export function isTokenExpired(token: string): boolean {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

export const clearCurrentTabSession = (): void => {
  if (typeof window === "undefined") return;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => sessionStorage.removeItem(key));
    sessionStorage.setItem(TAB_LOGGED_OUT_KEY, "1");
  } catch {
    // ignore storage errors
  }
};

export const readSavedAccountsFromStorage = (): SavedAccount[] => {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(SAVED_ACCOUNTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is SavedAccount =>
        Boolean(item && item.token && item.userId && item.role && !isTokenExpired(item.token))
    );
  } catch {
    return [];
  }
};

export function discardInvalidToken(token: string): void {
  if (localStorage.getItem(STORAGE_KEYS.TOKEN) === token) {
    Object.values(STORAGE_KEYS).forEach(key => localStorage.removeItem(key));
  }
  const accounts = readSavedAccountsFromStorage().filter(account => account.token !== token);
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
}
