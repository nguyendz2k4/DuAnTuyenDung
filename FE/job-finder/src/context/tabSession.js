export const TAB_LOGGED_OUT_KEY = "tab_logged_out";
export const SAVED_ACCOUNTS_KEY = "topjob_saved_user_accounts";

export const getTabAuthToken = () => typeof window === "undefined" ? null : sessionStorage.getItem("token");
export const getTabAuthUserRaw = () => typeof window === "undefined" ? null : sessionStorage.getItem("user");

export function isTokenExpired(token) {
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp === "number" && exp * 1000 <= Date.now();
  } catch {
    return false;
  }
}

export function readSavedAccounts() {
  try {
    const accounts = JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY) || "[]");
    return Array.isArray(accounts)
      ? accounts.filter(account => account?.token && !isTokenExpired(account.token))
      : [];
  } catch {
    return [];
  }
}

export function clearCurrentTabSession() {
  sessionStorage.removeItem("token");
  sessionStorage.removeItem("user");
  sessionStorage.setItem(TAB_LOGGED_OUT_KEY, "1");
}

export function discardInvalidToken(token) {
  if (localStorage.getItem("token") === token) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
  }
  const accounts = readSavedAccounts().filter(account => account.token !== token);
  localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify(accounts));
}
