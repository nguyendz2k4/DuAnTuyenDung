import React from "react";
import { act, render, screen, fireEvent } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider, useAuth, getTabAuthToken, getTabAuthUserRaw } from "./AuthContext";
import { getEmployerDashboardUrl } from "../utils/router";
import Header from "../pages/users/theme/header";
import { SAVED_ACCOUNTS_KEY } from "./tabSession";
import authService from "../services/authService";

jest.mock("../services/authService", () => ({ getEmployerStatus: jest.fn() }));

const TestAuthHarness = () => {
  const {
    user,
    token,
    isAuthenticated,
    login,
    logout,
    savedAccounts,
    switchAccount,
  } = useAuth();

  return (
    <div>
      <div data-testid="auth-status">{isAuthenticated ? "authenticated" : "guest"}</div>
      <div data-testid="auth-token">{token || ""}</div>
      <div data-testid="auth-email">{user?.email || ""}</div>
      <div data-testid="auth-name">{user?.full_name || ""}</div>
      <div data-testid="auth-role">{user?.role || ""}</div>
      <div data-testid="saved-count">{savedAccounts?.length || 0}</div>
      <button
        type="button"
        data-testid="login-user-a"
        onClick={() =>
          login("token-candidate-a", {
            id: 101,
            full_name: "Ứng Viên A",
            email: "candA@topjob.vn",
            role: "JobSeeker",
          })
        }
      >
        Login A
      </button>
      <button
        type="button"
        data-testid="login-employer-b"
        onClick={() =>
          login("token-employer-b", {
            id: 202,
            full_name: "Nhà Tuyển Dụng B",
            email: "hrB@topjob.vn",
            role: "Employer",
            employerApprovalStatus: "approved",
          })
        }
      >
        Login B
      </button>
      <button type="button" data-testid="logout-tab" onClick={() => logout()}>
        Logout Tab
      </button>
      {savedAccounts?.map((acc) => (
        <button
          key={acc.key || acc.id}
          type="button"
          data-testid={`switch-to-${acc.id}`}
          onClick={() => switchAccount(acc)}
        >
          Switch {acc.full_name}
        </button>
      ))}
    </div>
  );
};

describe("Employer status in the user header", () => {
  const candidate = { id: 101, full_name: "Test", email: "test@example.com", role: "JobSeeker" };
  const approved = {
    role: "Employer", approvalStatus: "approved", isProfileCompleted: true, token: "employer-token",
  };

  const renderHeader = () => render(
    <MemoryRouter>
      <AuthProvider>
        <TestAuthHarness />
        <Header />
      </AuthProvider>
    </MemoryRouter>
  );

  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    localStorage.setItem("token", "candidate-token");
    localStorage.setItem("user", JSON.stringify(candidate));
  });

  afterEach(() => jest.useRealTimers());

  test("a cached candidate without pending status gets the employer badge and a refreshed Dashboard session", async () => {
    authService.getEmployerStatus.mockResolvedValueOnce(approved);
    renderHeader();
    fireEvent.click(screen.getByText(candidate.full_name.charAt(0)));

    const link = await screen.findByRole("link", { name: /Vào Dashboard/i });
    expect(screen.getByText(/Phiên độc lập trên Tab này/)).toHaveTextContent("Nhà tuyển dụng");
    expect(screen.queryByText(/Đăng ký ngay/)).not.toBeInTheDocument();
    const handoff = new URLSearchParams(new URL(link.href).hash.slice(1));
    expect(handoff.get("sso_token")).toBe(approved.token);
    expect(JSON.parse(handoff.get("sso_user"))).toMatchObject({
      id: candidate.id, role: "Employer", employerApprovalStatus: "approved", isProfileCompleted: true,
    });
    expect(localStorage.getItem("token")).toBe(approved.token);
    expect(JSON.parse(localStorage.getItem(SAVED_ACCOUNTS_KEY))).toMatchObject([
      { id: candidate.id, role: "Employer", token: approved.token },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Mở menu điều hướng" }));
    expect(screen.getByRole("link", { name: "Vào Dashboard nhà tuyển dụng" })).toHaveAttribute("href", link.href);
  });

  test("returning to an old tab refreshes its role without taking over another tab's account", async () => {
    authService.getEmployerStatus
      .mockResolvedValueOnce({ role: "JobSeeker", approvalStatus: null, token: "unused-token" })
      .mockResolvedValueOnce({ role: "Employer", approvalStatus: null, token: "new-token" });
    renderHeader();
    expect(await screen.findByText(/Đăng ký ngay/)).toBeInTheDocument();
    expect(getTabAuthToken()).toBe("candidate-token");
    localStorage.setItem("token", "other-token");
    localStorage.setItem("user", JSON.stringify({ id: 202 }));

    fireEvent.focus(window);
    expect(await screen.findByRole("link", { name: /Vào Dashboard/i })).toHaveAttribute(
      "href", expect.stringContaining("sso_token=new-token")
    );
    expect(localStorage.getItem("token")).toBe("other-token");
    expect(JSON.parse(localStorage.getItem("user")).id).toBe(202);
  });

  test("polls only while approval is pending and stops once approved", async () => {
    jest.useFakeTimers();
    localStorage.setItem("user", JSON.stringify({ ...candidate, employerApprovalStatus: "pending" }));
    authService.getEmployerStatus
      .mockResolvedValueOnce({ role: "JobSeeker", approvalStatus: "pending" })
      .mockResolvedValueOnce(approved);
    renderHeader();
    expect(await screen.findByText(/Chờ Admin duyệt/)).toBeInTheDocument();
    await act(async () => { jest.advanceTimersByTime(8000); });
    expect(screen.getByRole("link", { name: /Vào Dashboard/i })).toBeInTheDocument();
    await act(async () => { jest.advanceTimersByTime(16000); });
    expect(authService.getEmployerStatus).toHaveBeenCalledTimes(2);
  });

  test("a delayed response cannot replace the account selected in the meantime", async () => {
    let finish;
    authService.getEmployerStatus.mockReturnValueOnce(new Promise(resolve => { finish = resolve; }));
    renderHeader();
    fireEvent.click(screen.getByTestId("login-employer-b"));
    await act(async () => { finish(approved); });
    expect(getTabAuthToken()).toBe("token-employer-b");
    expect(JSON.parse(getTabAuthUserRaw()).id).toBe(202);
  });
});

describe("Per-Tab Independent Auth Session & Quick Account Switcher", () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  test("1. Pins initial localStorage session into tab sessionStorage and isolates from other tabs' localStorage changes", () => {
    localStorage.setItem("token", "token-tab-1");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 1,
        full_name: "Ứng Viên Tab 1",
        email: "tab1@topjob.vn",
        role: "JobSeeker",
      })
    );

    render(
      <AuthProvider>
        <TestAuthHarness />
      </AuthProvider>
    );

    // Tab 1 pins token and user into its own sessionStorage
    expect(sessionStorage.getItem("token")).toBe("token-tab-1");
    expect(screen.getByTestId("auth-email")).toHaveTextContent("tab1@topjob.vn");

    // Simulate Tab 2 logging in as another user (modifying localStorage and firing StorageEvent)
    localStorage.setItem("token", "token-tab-2");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 2,
        full_name: "Ứng Viên Tab 2",
        email: "tab2@topjob.vn",
        role: "JobSeeker",
      })
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "token",
        newValue: "token-tab-2",
      })
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "user",
        newValue: localStorage.getItem("user"),
      })
    );

    // Tab 1 MUST NOT be overwritten or logged out!
    expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated");
    expect(screen.getByTestId("auth-token")).toHaveTextContent("token-tab-1");
    expect(screen.getByTestId("auth-email")).toHaveTextContent("tab1@topjob.vn");
    expect(getTabAuthToken()).toBe("token-tab-1");
    expect(JSON.parse(getTabAuthUserRaw()).email).toBe("tab1@topjob.vn");
  });

  test("2. Logging out on current tab only clears current tab's sessionStorage and sets tab_logged_out='1' without wiping localStorage", () => {
    render(
      <AuthProvider>
        <TestAuthHarness />
      </AuthProvider>
    );

    fireEvent.click(screen.getByTestId("login-user-a"));
    expect(screen.getByTestId("auth-status")).toHaveTextContent("authenticated");
    expect(sessionStorage.getItem("token")).toBe("token-candidate-a");
    expect(localStorage.getItem("token")).toBe("token-candidate-a");

    // Logout on this tab
    fireEvent.click(screen.getByTestId("logout-tab"));
    expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    expect(sessionStorage.getItem("token")).toBeNull();
    expect(sessionStorage.getItem("user")).toBeNull();
    expect(sessionStorage.getItem("tab_logged_out")).toBe("1");

    // localStorage remains intact so other tabs are not disrupted
    expect(localStorage.getItem("token")).toBe("token-candidate-a");
    expect(getTabAuthToken()).toBeNull();
  });

  test("3. Saves multiple accounts to savedAccounts and supports 1-click switchAccount on current tab", () => {
    render(
      <AuthProvider>
        <TestAuthHarness />
      </AuthProvider>
    );

    // Login Account A
    fireEvent.click(screen.getByTestId("login-user-a"));
    expect(screen.getByTestId("auth-email")).toHaveTextContent("candA@topjob.vn");
    expect(screen.getByTestId("saved-count")).toHaveTextContent("1");

    // Login Account B on this tab
    fireEvent.click(screen.getByTestId("login-employer-b"));
    expect(screen.getByTestId("auth-email")).toHaveTextContent("hrB@topjob.vn");
    expect(screen.getByTestId("saved-count")).toHaveTextContent("2");

    // Switch back to Account A with 1 click
    fireEvent.click(screen.getByTestId("switch-to-101"));
    expect(screen.getByTestId("auth-email")).toHaveTextContent("candA@topjob.vn");
    expect(sessionStorage.getItem("token")).toBe("token-candidate-a");
  });

  test("4. getEmployerDashboardUrl uses the current tab's sessionStorage token and user", () => {
    sessionStorage.setItem("token", "employer-tab-specific-jwt");
    sessionStorage.setItem(
      "user",
      JSON.stringify({
        id: 202,
        full_name: "Nhà Tuyển Dụng B",
        email: "hrB@topjob.vn",
        role: "Employer",
      })
    );
    // Even if localStorage has another user's token
    localStorage.setItem("token", "other-tab-candidate-jwt");

    const url = getEmployerDashboardUrl("/");
    expect(url).toContain("sso_token=employer-tab-specific-jwt");
    expect(url).toContain(encodeURIComponent("hrB@topjob.vn"));
  });

  test("a guest tab cannot hand off another tab's account or mix a partial session with it", () => {
    localStorage.setItem("token", "other-token");
    localStorage.setItem("user", JSON.stringify({ id: 2, role: "Employer" }));
    expect(getTabAuthToken()).toBeNull();
    expect(getEmployerDashboardUrl()).toMatch(/\/signin$/);
    sessionStorage.setItem("token", "partial-session");
    expect(getEmployerDashboardUrl()).toMatch(/\/signin$/);
  });

  test("an expired employer session is removed without losing a different saved account", () => {
    const expired = `header.${btoa(JSON.stringify({ exp: 1 }))}.signature`;
    const employer = { id: 2, role: "Employer" };
    localStorage.setItem("token", expired);
    localStorage.setItem("user", JSON.stringify(employer));
    localStorage.setItem(SAVED_ACCOUNTS_KEY, JSON.stringify([
      { ...employer, token: expired }, { id: 1, token: "candidate-token" },
    ]));
    render(<AuthProvider><TestAuthHarness /></AuthProvider>);
    expect(screen.getByTestId("auth-status")).toHaveTextContent("guest");
    expect(screen.getByTestId("saved-count")).toHaveTextContent("1");
    expect(localStorage.getItem("token")).toBeNull();
    expect(localStorage.getItem(SAVED_ACCOUNTS_KEY)).not.toContain(expired);
  });

  test("5. Header user dropdown displays Quick Account Switcher and 'Đăng nhập tài khoản khác trên tab này'", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <TestAuthHarness />
          <Header />
        </AuthProvider>
      </MemoryRouter>
    );

    // Login Account A then Account B so savedAccounts has 2 accounts
    fireEvent.click(screen.getByTestId("login-user-a"));
    fireEvent.click(screen.getByTestId("login-employer-b"));

    // Open Header user menu
    fireEvent.click(screen.getByText("N"));

    expect(screen.getByTestId("quick-switch-accounts")).toBeInTheDocument();
    expect(screen.getByTestId("login-another-account-btn")).toBeInTheDocument();

    // Click quick switch to Account A inside Header menu
    const switchBtn = screen.getByTestId("quick-switch-account-item");
    fireEvent.click(switchBtn);

    expect(screen.getByTestId("auth-email")).toHaveTextContent("candA@topjob.vn");
  });
});
