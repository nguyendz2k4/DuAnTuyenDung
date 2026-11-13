import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../../../context/AuthContext";
import { ROUTES } from "../../../utils/router";

export default function GoogleCallback() {
  const navigate = useNavigate();
  const { login } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const userStr = params.get("user");

    if (token && userStr) {
      try {
        let raw = userStr;
        try {
          if (raw.startsWith("%7B") || raw.startsWith("%7b")) {
            raw = decodeURIComponent(raw);
          }
        } catch {
          // URLSearchParams.get() đã tự giải mã sẵn
        }
        const parsed = JSON.parse(raw);
        const normalized = {
          id: parsed.Id || parsed.id,
          full_name: parsed.FullName || parsed.full_name,
          email: parsed.Email || parsed.email,
          avatar: parsed.Avatar || parsed.avatar || null,
          role: parsed.Role || parsed.role,
          employerApprovalStatus: parsed.EmployerApprovalStatus || parsed.employerApprovalStatus || null,
          isProfileCompleted: parsed.IsProfileCompleted ?? parsed.isProfileCompleted ?? null,
        };
        // Dùng AuthContext thay vì ghi localStorage trực tiếp
        login(token, normalized);
      } catch (err) {
        console.error("Lỗi parse user data từ Google callback:", err);
      }
    }

    navigate(ROUTES.USER.HOME, { replace: true });
  }, [navigate, login]);

  return <div style={{ padding: 20 }}>Đang đăng nhập...</div>;
}
