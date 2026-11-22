import { useState } from "react";
import { DropdownItem } from "../ui/dropdown/DropdownItem";
import { Dropdown } from "../ui/dropdown/Dropdown";
import { useNavigate } from "react-router";
import { useAuth, type SavedAccount } from "../../context/AuthContext";
import { API_BASE_URL } from "../../services/apiConfig";

function getRoleMeta(role?: string) {
  const r = (role || "").toLowerCase();
  if (r === "admin") {
    return {
      label: "Admin",
      badgeClass:
        "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-500/20 dark:text-indigo-300 dark:border-indigo-500/30",
    };
  }
  if (r === "support") {
    return {
      label: "Người hỗ trợ",
      badgeClass:
        "bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30",
    };
  }
  if (r === "employer") {
    return {
      label: "Nhà tuyển dụng",
      badgeClass:
        "bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30",
    };
  }
  return {
    label: role || "Khách",
    badgeClass:
      "bg-gray-100 text-gray-700 border-gray-200 dark:bg-gray-800 dark:text-gray-300 dark:border-gray-700",
  };
}

function resolveAvatarUrl(avatar?: string): string {
  if (!avatar) return "/images/user/owner.jpg";
  if (
    avatar.startsWith("http://") ||
    avatar.startsWith("https://") ||
    avatar.startsWith("data:") ||
    avatar.startsWith("blob:")
  ) {
    return avatar;
  }
  return `${API_BASE_URL}${avatar.startsWith("/") ? "" : "/"}${avatar}`;
}

export default function UserDropdown() {
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();
  const {
    user,
    savedAccounts,
    logout: authLogout,
    switchAccount,
    openAccountInNewTab,
    removeSavedAccount,
  } = useAuth();

  const userName = user?.fullName || "Guest";
  const userEmail = user?.email || "guest@example.com";
  const currentRoleMeta = getRoleMeta(user?.role);
  const isEmployer = (user?.role || "").toLowerCase() === "employer";

  function toggleDropdown() {
    setIsOpen(!isOpen);
  }

  function closeDropdown() {
    setIsOpen(false);
  }

  function handleLogout() {
    closeDropdown();
    authLogout();
    navigate("/signin");
  }

  function handleSwitchAccountOnThisTab(account: SavedAccount) {
    switchAccount(account);
    closeDropdown();
    navigate("/");
  }

  function handleOpenInNewTab(account: SavedAccount) {
    openAccountInNewTab(account);
    closeDropdown();
  }

  return (
    <div className="relative">
      <button
        onClick={toggleDropdown}
        className="flex items-center text-gray-700 dropdown-toggle dark:text-gray-300"
      >
        <span className="mr-3 overflow-hidden rounded-full h-11 w-11 border border-gray-200 dark:border-gray-700 flex-shrink-0">
          <img
            src={resolveAvatarUrl(user?.avatar)}
            alt={userName}
            className="h-full w-full object-cover"
            onError={(e) => {
              (e.currentTarget as HTMLImageElement).src = "/images/user/owner.jpg";
            }}
          />
        </span>

        <div className="flex flex-col items-start mr-2 text-left">
          <div className="flex items-center gap-1.5">
            <span className="block font-semibold text-theme-sm text-gray-800 dark:text-white leading-tight">
              {userName}
            </span>
            <span
              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${currentRoleMeta.badgeClass}`}
            >
              {currentRoleMeta.label}
            </span>
          </div>
          <span className="text-[11px] text-gray-500 dark:text-gray-400">
            Phiên độc lập theo Tab
          </span>
        </div>

        <svg
          className={`stroke-gray-500 dark:stroke-gray-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          width="18"
          height="20"
          viewBox="0 0 18 20"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4.3125 8.65625L9 13.3437L13.6875 8.65625"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <Dropdown
        isOpen={isOpen}
        onClose={closeDropdown}
        className="absolute right-0 mt-[17px] flex w-[340px] flex-col rounded-2xl border border-gray-200 bg-white p-3.5 shadow-theme-lg dark:border-gray-800 dark:bg-gray-dark z-50"
      >
        {/* Thông tin tài khoản hiện tại của Tab */}
        <div className="rounded-xl bg-gray-50 dark:bg-gray-800/70 p-3 border border-gray-100 dark:border-gray-800">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-gray-800 text-theme-sm dark:text-white truncate">
              {userName}
            </span>
            <span
              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border flex-shrink-0 ${currentRoleMeta.badgeClass}`}
            >
              {currentRoleMeta.label}
            </span>
          </div>
          <span className="mt-0.5 block text-theme-xs text-gray-500 dark:text-gray-400 truncate">
            {userEmail}
          </span>
          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
            <span className="h-2 w-2 rounded-full bg-emerald-500 inline-block"></span>
            Phiên đăng nhập riêng của Tab này
          </div>
        </div>

        <ul className="flex flex-col gap-1 pt-3 pb-2.5 border-b border-gray-200 dark:border-gray-800">
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to="/profile"
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-gray-200"
            >
              <svg
                className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M12 3.5C7.30558 3.5 3.5 7.30558 3.5 12C3.5 14.1526 4.3002 16.1184 5.61936 17.616C6.17279 15.3096 8.24852 13.5955 10.7246 13.5955H13.2746C15.7509 13.5955 17.8268 15.31 18.38 17.6167C19.6996 16.119 20.5 14.153 20.5 12C20.5 7.30558 16.6944 3.5 12 3.5ZM17.0246 18.8566V18.8455C17.0246 16.7744 15.3457 15.0955 13.2746 15.0955H10.7246C8.65354 15.0955 6.97461 16.7744 6.97461 18.8455V18.856C8.38223 19.8895 10.1198 20.5 12 20.5C13.8798 20.5 15.6171 19.8898 17.0246 18.8566ZM2 12C2 6.47715 6.47715 2 12 2C17.5228 2 22 6.47715 22 12C22 17.5228 17.5228 22 12 22C6.47715 22 2 17.5228 2 12ZM11.9991 7.25C10.8847 7.25 9.98126 8.15342 9.98126 9.26784C9.98126 10.3823 10.8847 11.2857 11.9991 11.2857C13.1135 11.2857 14.0169 10.3823 14.0169 9.26784C14.0169 8.15342 13.1135 7.25 11.9991 7.25ZM8.48126 9.26784C8.48126 7.32499 10.0563 5.75 11.9991 5.75C13.9419 5.75 15.5169 7.32499 15.5169 9.26784C15.5169 11.2107 13.9419 12.7857 11.9991 12.7857C10.0563 12.7857 8.48126 11.2107 8.48126 9.26784Z"
                  fill=""
                />
              </svg>
              Thông tin cá nhân
            </DropdownItem>
          </li>
          <li>
            <DropdownItem
              onItemClick={closeDropdown}
              tag="a"
              to={isEmployer ? "/employer/support" : "/support/inbox"}
              className="flex items-center gap-3 px-3 py-2 font-medium text-gray-700 rounded-lg group text-theme-sm hover:bg-gray-100 hover:text-gray-700 dark:text-gray-300 dark:hover:bg-white/5 dark:hover:text-gray-200"
            >
              <svg
                className="fill-gray-500 group-hover:fill-gray-700 dark:fill-gray-400 dark:group-hover:fill-gray-300"
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <path
                  fillRule="evenodd"
                  clipRule="evenodd"
                  d="M3.5 12C3.5 7.30558 7.30558 3.5 12 3.5C16.6944 3.5 20.5 7.30558 20.5 12C20.5 16.6944 16.6944 20.5 12 20.5C7.30558 20.5 3.5 16.6944 3.5 12ZM12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12C22 6.47715 17.5228 2 12 2ZM11.0991 7.52507C11.0991 8.02213 11.5021 8.42507 11.9991 8.42507H12.0001C12.4972 8.42507 12.9001 8.02213 12.9001 7.52507C12.9001 7.02802 12.4972 6.62507 12.0001 6.62507H11.9991C11.5021 6.62507 11.0991 7.02802 11.0991 7.52507ZM12.0001 17.3714C11.5859 17.3714 11.2501 17.0356 11.2501 16.6214V10.9449C11.2501 10.5307 11.5859 10.1949 12.0001 10.1949C12.4143 10.1949 12.7501 10.5307 12.7501 10.9449V16.6214C12.7501 17.0356 12.4143 17.3714 12.0001 17.3714Z"
                  fill=""
                />
              </svg>
              Trung tâm Hỗ trợ
            </DropdownItem>
          </li>
        </ul>

        {/* Chuyển đổi nhanh tài khoản (Đa phiên theo Tab) */}
        <div className="pt-3 pb-2.5 border-b border-gray-200 dark:border-gray-800">
          <div className="px-1 mb-2 flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Chuyển đổi nhanh tài khoản (Theo Tab)
            </span>
            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400">
              {savedAccounts.length} đã lưu
            </span>
          </div>

          {savedAccounts.length > 0 ? (
            <div className="max-h-52 overflow-y-auto space-y-1.5 pr-0.5">
              {savedAccounts.map((acc) => {
                const isCurrent =
                  String(acc.userId) === String(user?.userId) &&
                  (acc.role || "").toLowerCase() === (user?.role || "").toLowerCase();
                const meta = getRoleMeta(acc.role);

                return (
                  <div
                    key={`${acc.role}-${acc.userId}-${acc.email}`}
                    className={`flex items-center justify-between gap-2 rounded-xl p-2 border transition ${
                      isCurrent
                        ? "border-indigo-200 bg-indigo-50/60 dark:border-indigo-500/30 dark:bg-indigo-500/10"
                        : "border-gray-100 bg-gray-50/60 hover:bg-gray-100 dark:border-gray-800 dark:bg-gray-800/40 dark:hover:bg-gray-800"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => !isCurrent && handleSwitchAccountOnThisTab(acc)}
                      className={`flex items-center gap-2.5 flex-1 min-w-0 text-left ${
                        isCurrent ? "cursor-default" : "cursor-pointer"
                      }`}
                      title={
                        isCurrent
                          ? "Đang sử dụng ở tab này"
                          : `Chuyển tab này sang ${acc.fullName} (${meta.label})`
                      }
                    >
                      <div className="h-8 w-8 rounded-full bg-indigo-600 text-white text-xs font-bold flex items-center justify-center flex-shrink-0 overflow-hidden">
                        {acc.avatar ? (
                          <img
                            src={resolveAvatarUrl(acc.avatar)}
                            alt={acc.fullName}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          (acc.fullName || "U").charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-gray-800 dark:text-white truncate">
                            {acc.fullName}
                          </span>
                          <span
                            className={`px-1.5 py-0.2 rounded text-[10px] font-semibold border flex-shrink-0 ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                        </div>
                        <span className="block text-[11px] text-gray-500 dark:text-gray-400 truncate">
                          {acc.email}
                        </span>
                      </div>
                    </button>

                    <div className="flex items-center gap-1 flex-shrink-0">
                      <button
                        type="button"
                        onClick={() => handleOpenInNewTab(acc)}
                        className="px-2 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-indigo-50 text-indigo-600 border border-gray-200 dark:bg-gray-900 dark:border-gray-700 dark:text-indigo-400 transition"
                        title="Mở tài khoản này trong 1 Tab mới độc lập"
                      >
                        Tab mới ↗
                      </button>
                      {!isCurrent && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            removeSavedAccount(acc.userId, acc.role);
                          }}
                          className="p-1 text-gray-400 hover:text-red-500 text-xs transition"
                          title="Xóa khỏi danh sách lưu nhanh"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-xs text-gray-500 px-1 py-1">
              Chưa có tài khoản nào được lưu.
            </p>
          )}

          <button
            type="button"
            onClick={handleLogout}
            className="mt-2 flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl border border-dashed border-indigo-300 bg-indigo-50/50 hover:bg-indigo-100/70 text-indigo-700 dark:border-indigo-500/40 dark:bg-indigo-500/10 dark:text-indigo-300 text-xs font-semibold transition"
          >
            <span>➕ Đăng nhập tài khoản khác ở tab này</span>
          </button>
        </div>

        <button
          onClick={handleLogout}
          className="flex items-center gap-3 px-3 py-2 mt-2 font-medium text-red-600 rounded-lg group text-theme-sm hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-500/10 w-full text-left transition"
        >
          <svg
            className="fill-current"
            width="20"
            height="20"
            viewBox="0 0 24 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M15.1007 19.247C14.6865 19.247 14.3507 18.9112 14.3507 18.497L14.3507 14.245H12.8507V18.497C12.8507 19.7396 13.8581 20.747 15.1007 20.747H18.5007C19.7434 20.747 20.7507 19.7396 20.7507 18.497L20.7507 5.49609C20.7507 4.25345 19.7433 3.24609 18.5007 3.24609H15.1007C13.8581 3.24609 12.8507 4.25345 12.8507 5.49609V9.74501L14.3507 9.74501V5.49609C14.3507 5.08188 14.6865 4.74609 15.1007 4.74609L18.5007 4.74609C18.9149 4.74609 19.2507 5.08188 19.2507 5.49609L19.2507 18.497C19.2507 18.9112 18.9149 19.247 18.5007 19.247H15.1007ZM3.25073 11.9984C3.25073 12.2144 3.34204 12.4091 3.48817 12.546L8.09483 17.1556C8.38763 17.4485 8.86251 17.4487 9.15549 17.1559C9.44848 16.8631 9.44863 16.3882 9.15583 16.0952L5.81116 12.7484L16.0007 12.7484C16.4149 12.7484 16.7507 12.4127 16.7507 11.9984C16.7507 11.5842 16.4149 11.2484 16.0007 11.2484L5.81528 11.2484L9.15585 7.90554C9.44864 7.61255 9.44847 7.13767 9.15547 6.84488C8.86248 6.55209 8.3876 6.55226 8.09481 6.84525L3.52309 11.4202C3.35673 11.5577 3.25073 11.7657 3.25073 11.9984Z"
              fill=""
            />
          </svg>
          Đăng xuất khỏi tab này
        </button>
      </Dropdown>
    </div>
  );
}
