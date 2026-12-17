import jobService from "../../services/jobService";
import React from "react";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../../context/AuthContext";
import { FavoriteProvider } from "../../context/FavoriteContext";
import RouterCustom from "../../router";
import Header from "../users/theme/header";
import authService from "../../services/authService";
import { clearOpenAdminDataCache } from "../../services/openAdminDataService";

jest.mock("../../services/jobService", () => ({
  __esModule: true,
  default: { getPackages: jest.fn() },
}));

beforeEach(() => { jobService.getPackages.mockResolvedValue(null); });

jest.mock("../../services/authService", () => ({
  __esModule: true,
  default: {
    login: jest.fn(),
    register: jest.fn(),
    registerEmployer: jest.fn(),
    submitEmployerInquiry: jest.fn(),
    getGoogleLoginUrl: jest.fn(() => "http://localhost:5000/api/auth/google-login"),
    getFacebookLoginUrl: jest.fn(() => "http://localhost:5000/api/auth/facebook-login"),
  },
}));

const MOCK_PROVINCES_RESPONSE = {
  country: { code: "vn", name_en: "Vietnam" },
  level: { key: "province", name_local: "Tỉnh/Thành phố", name_en: "Province/City" },
  count: 2,
  entities: [
    { id: "01", name_local: "Hà Nội", name_en: "Hanoi", slug: "ha-noi-01", lat: 21, lon: 105.698 },
    {
      id: "79",
      name_local: "Hồ Chí Minh",
      name_en: "Ho Chi Minh City",
      slug: "ho-chi-minh-79",
      lat: 10.776,
      lon: 106.701,
    },
  ],
};

const MOCK_HANOI_WARDS_RESPONSE = {
  country: { code: "vn", name_en: "Vietnam" },
  level: { key: "province", name_local: "Tỉnh/Thành phố", name_en: "Province/City" },
  entity: { id: "01", name_local: "Hà Nội", name_en: "Hanoi", slug: "ha-noi-01" },
  children: {
    level: "ward",
    count: 2,
    entities: [
      {
        id: "00004",
        name_local: "Ba Đình",
        name_en: "Ba Dinh",
        slug: "ba-dinh-00004",
        parent_id: "01",
      },
      {
        id: "00070",
        name_local: "Hoàn Kiếm",
        name_en: "Hoan Kiem",
        slug: "hoan-kiem-00070",
        parent_id: "01",
      },
    ],
  },
};

const renderAtRoute = (initialRoute = "/nha-tuyen-dung") => {
  return render(
    <MemoryRouter initialEntries={[initialRoute]}>
      <AuthProvider>
        <FavoriteProvider>
          <RouterCustom />
        </FavoriteProvider>
      </AuthProvider>
    </MemoryRouter>
  );
};

describe("Employer Portal (Cổng Nhà Tuyển Dụng) Redesign", () => {
  beforeEach(() => {
    localStorage.clear();
    clearOpenAdminDataCache();
    jest.clearAllMocks();

    global.fetch = jest.fn((url) => {
      const urlStr = String(url);
      if (urlStr.includes("api.openadmindata.org/api/v1/vn/province/ha-noi-01.json")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_HANOI_WARDS_RESPONSE),
        });
      }
      if (urlStr.includes("api.openadmindata.org/api/v1/vn/province.json")) {
        return Promise.resolve({
          ok: true,
          json: () => Promise.resolve(MOCK_PROVINCES_RESPONSE),
        });
      }
      return Promise.resolve({
        ok: true,
        json: () => Promise.resolve({}),
      });
    });
  });

  test("1. Header renders employer registration link opening in a new tab (_blank) to /nha-tuyen-dung", () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <Header />
        </AuthProvider>
      </MemoryRouter>
    );

    const empLink = screen.getByText(/Đăng ký ngay »/i).closest("a");
    expect(empLink).toBeInTheDocument();
    expect(empLink).toHaveAttribute("href", "/nha-tuyen-dung");
    expect(empLink).toHaveAttribute("target", "_blank");
  });

  test("2. Solutions tab (/nha-tuyen-dung) renders Navbar, AI section, Senior Platform, and Building/Elevator Media Campaign", () => {
    renderAtRoute("/nha-tuyen-dung");

    expect(screen.getByTestId("employer-portal-page")).toBeInTheDocument();
    expect(screen.getAllByText("Giải pháp").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Báo giá").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Liên hệ").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Hỗ trợ").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Đăng nhập").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Đăng ký").length).toBeGreaterThan(0);

    expect(screen.getByText(/Tuyển ứng viên phù hợp cùng với AI/i)).toBeInTheDocument();
    expect(
      screen.getByText(/NỀN TẢNG DÀNH RIÊNG CHO ỨNG VIÊN NHIỀU NĂM KINH NGHIỆM/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/CHIẾN DỊCH TRUYỀN THÔNG ĐẶC THÙ: TRUYỀN THÔNG TOÀ NHÀ, THANG MÁY/i)
    ).toBeInTheDocument();
  });

  test("3. Language switcher toggles between Vietnamese (VN) and English (EN)", () => {
    renderAtRoute("/nha-tuyen-dung");

    const langToggle = screen.getByTestId("ep-lang-toggle");
    fireEvent.click(langToggle);

    const englishOption = screen.getByRole("menuitem", { name: /English/i });
    fireEvent.click(englishOption);

    expect(
      screen.getByText(/DEDICATED PLATFORM FOR EXPERIENCED & SENIOR CANDIDATES/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/SPECIALIZED MEDIA CAMPAIGNS: OFFICE BUILDING & ELEVATOR ADVERTISING/i)
    ).toBeInTheDocument();
  });

  test("Prices reflect subsequent catalog edits", async () => {
    jobService.getPackages.mockResolvedValueOnce({ data: [{ name: "Plus", price: 11000 }] });
    renderAtRoute("/nha-tuyen-dung/bao-gia");
    await waitFor(() => expect(screen.getByTestId("pricing-card-plus")).toHaveTextContent("11.000đ"));
  });

  test("4. Pricing tab (/nha-tuyen-dung/bao-gia) displays Standard (Miễn phí - 15 bài đăng), Plus (10.000đ), Pro (12.000đ), Ultra (14.000đ) and comparison table", () => {
    renderAtRoute("/nha-tuyen-dung/bao-gia");

    expect(screen.getByTestId("pricing-card-standard")).toHaveTextContent("Miễn phí");
    expect(screen.getByTestId("pricing-card-standard")).toHaveTextContent("Giới hạn 15 bài đăng");
    expect(screen.getByTestId("pricing-card-plus")).toHaveTextContent("10.000đ");
    expect(screen.getByTestId("pricing-card-pro")).toHaveTextContent("12.000đ");
    expect(screen.getByTestId("pricing-card-ultra")).toHaveTextContent("14.000đ");

    expect(screen.getByText(/Vị trí hiển thị ưu tiên\/ Top Impression/i)).toBeInTheDocument();
    expect(screen.getByText(/Đẩy top tự động hàng tuần\/ Re-Top/i)).toBeInTheDocument();
    expect(screen.getAllByText(/500 Credits/i).length).toBeGreaterThan(0);
    expect(screen.getAllByText(/60 Credits\/ 3 tin/i).length).toBeGreaterThan(0);
  });

  test("5. Contact tab (/nha-tuyen-dung/lien-he) displays consultation options and hotlines 0384960867, 0383614381", () => {
    renderAtRoute("/nha-tuyen-dung/lien-he");

    expect(screen.getByText("0384960867")).toBeInTheDocument();
    expect(screen.getByText("0383614381")).toBeInTheDocument();

    expect(screen.getByRole("option", { name: "Tôi muốn đăng tin miễn phí" })).toBeInTheDocument();
    expect(
      screen.getByRole("option", { name: "Tôi muốn tìm hiểu thêm về các gói dịch vụ" })
    ).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Tôi muốn hướng dẫn thanh toán" })).toBeInTheDocument();
    expect(screen.getByRole("option", { name: "Khác" })).toBeInTheDocument();
  });

  test("6. Register tab (/nha-tuyen-dung/dang-ky) validates terms, submits employer registration, and displays pending Admin approval message", async () => {
    authService.registerEmployer.mockResolvedValueOnce({
      token: "pending-employer-jwt-token",
      approvalStatus: "pending",
      user: {
        id: 501,
        full_name: "Trần Minh Quân",
        email: "hr@techcorp.vn",
        role: "JobSeeker",
        employerApprovalStatus: "pending",
      },
    });

    renderAtRoute("/nha-tuyen-dung/dang-ky");

    const regulationBox = screen.getByTestId("employer-regulation-box");
    expect(regulationBox).toHaveTextContent(
      /Để đảm bảo chất lượng dịch vụ, TopCV không cho phép một người dùng tạo nhiều tài khoản khác nhau/i
    );
    expect(screen.getByRole("link", { name: /Chính sách quyền riêng tư/i })).toHaveAttribute(
      "href",
      "https://tuyendung.topcv.vn/privacy-policy"
    );
    expect(screen.getByRole("link", { name: /Điều khoản dịch vụ/i })).toHaveAttribute(
      "href",
      "https://tuyendung.topcv.vn/term-of-services"
    );

    fireEvent.change(screen.getByLabelText(/Email đăng nhập/i), {
      target: { value: "hr@techcorp.vn" },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu \*/i), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByLabelText(/Nhập lại mật khẩu/i), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByLabelText(/Họ và tên \*/i), {
      target: { value: "Trần Minh Quân" },
    });
    fireEvent.change(screen.getByLabelText(/Số điện thoại cá nhân/i), {
      target: { value: "0384960867" },
    });
    fireEvent.change(screen.getByLabelText(/Công ty \*/i), {
      target: { value: "Công ty Cổ phần TechCorp" },
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "https://api.openadmindata.org/api/v1/vn/province.json"
      );
      expect(screen.getByRole("option", { name: "Hà Nội" })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), {
      target: { value: "Hà Nội" },
    });

    await waitFor(() => {
      expect(global.fetch).toHaveBeenCalledWith(
        "https://api.openadmindata.org/api/v1/vn/province/ha-noi-01.json"
      );
      expect(screen.getByRole("option", { name: "Ba Đình" })).toBeInTheDocument();
    });

    fireEvent.change(screen.getByLabelText(/Phường \/ Xã/i), {
      target: { value: "Ba Đình" },
    });

    // Check required policy checkboxes
    const checkboxes = screen.getAllByRole("checkbox");
    checkboxes.forEach((cb) => {
      if (!cb.checked) fireEvent.click(cb);
    });

    fireEvent.click(screen.getByRole("button", { name: /Hoàn tất đăng ký Nhà tuyển dụng/i }));

    await waitFor(() => {
      expect(authService.registerEmployer).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "hr@techcorp.vn",
          fullName: "Trần Minh Quân",
          gender: "Nam",
          phone: "0384960867",
          companyName: "Công ty Cổ phần TechCorp",
          workLocation: "Hà Nội",
          ward: "Ba Đình",
          agreeTerms: true,
        })
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("employer-register-pending-success")).toHaveTextContent(
        /chờ Admin phê duyệt/i
      );
    });
  });

  test("7. Logged-in user (Google/Email) registering as Employer with the same email submits upgrade request for Admin approval without requiring password or company email", async () => {
    localStorage.setItem("token", "jobseeker-jwt-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 77,
        full_name: "Nguyễn Văn Sinh Viên",
        email: "sinhvien@gmail.com",
        role: "JobSeeker",
      })
    );

    authService.registerEmployer.mockResolvedValueOnce({
      token: "pending-employer-jwt-token",
      approvalStatus: "pending",
      user: {
        id: 77,
        full_name: "Nguyễn Văn Sinh Viên",
        email: "sinhvien@gmail.com",
        role: "JobSeeker",
        employerApprovalStatus: "pending",
      },
    });

    renderAtRoute("/nha-tuyen-dung/dang-ky");

    expect(screen.getByTestId("employer-upgrade-notice")).toHaveTextContent("sinhvien@gmail.com");
    expect(screen.getByLabelText(/Email đăng nhập/i)).toHaveValue("sinhvien@gmail.com");
    expect(screen.getByLabelText(/Họ và tên \*/i)).toHaveValue("Nguyễn Văn Sinh Viên");

    fireEvent.change(screen.getByLabelText(/Số điện thoại cá nhân/i), {
      target: { value: "0384960867" },
    });
    fireEvent.change(screen.getByLabelText(/Công ty \*/i), {
      target: { value: "Đồ Án Học Tập Team" },
    });

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Hà Nội" })).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/Địa điểm làm việc/i), {
      target: { value: "Hà Nội" },
    });

    await waitFor(() => {
      expect(screen.getByRole("option", { name: "Ba Đình" })).toBeInTheDocument();
    });
    fireEvent.change(screen.getByLabelText(/Phường \/ Xã/i), {
      target: { value: "Ba Đình" },
    });

    const checkboxes = screen.getAllByRole("checkbox");
    checkboxes.forEach((cb) => {
      if (!cb.checked) fireEvent.click(cb);
    });

    fireEvent.click(screen.getByRole("button", { name: /Hoàn tất đăng ký Nhà tuyển dụng/i }));

    await waitFor(() => {
      expect(authService.registerEmployer).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "sinhvien@gmail.com",
          fullName: "Nguyễn Văn Sinh Viên",
          companyName: "Đồ Án Học Tập Team",
        })
      );
    });

    await waitFor(() => {
      expect(screen.getByTestId("employer-register-pending-success")).toBeInTheDocument();
    });

    const updatedUser = JSON.parse(localStorage.getItem("user"));
    expect(updatedUser.employerApprovalStatus).toBe("pending");
  });

  test("9. Approved Employer sees 'Vào dashboard »' in Header redirecting to admin-dashboard with SSO parameters", () => {
    localStorage.setItem("token", "approved-employer-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 88,
        full_name: "HR Approved",
        email: "hr@approved.vn",
        role: "Employer",
        employerApprovalStatus: "approved",
        isProfileCompleted: false,
      })
    );

    render(
      <MemoryRouter>
        <AuthProvider>
          <Header />
        </AuthProvider>
      </MemoryRouter>
    );

    const dashLink = screen.getByText(/Vào dashboard »/i).closest("a");
    expect(dashLink).toBeInTheDocument();
    expect(dashLink.getAttribute("href")).toContain("http://localhost:5173/");
    expect(dashLink.getAttribute("href")).toContain("sso_token=approved-employer-token");
  });

  test("8. Logged-in user cannot switch role using a different email than the currently logged-in account", async () => {
    localStorage.setItem("token", "jobseeker-jwt-token");
    localStorage.setItem(
      "user",
      JSON.stringify({
        id: 77,
        full_name: "Nguyễn Văn Sinh Viên",
        email: "sinhvien@gmail.com",
        role: "JobSeeker",
      })
    );

    renderAtRoute("/nha-tuyen-dung/dang-ky");

    fireEvent.change(screen.getByLabelText(/Email đăng nhập/i), {
      target: { value: "emailkhac@gmail.com" },
    });
    fireEvent.change(screen.getByLabelText(/^Mật khẩu \*/i), {
      target: { value: "Password123!" },
    });
    fireEvent.change(screen.getByLabelText(/Nhập lại mật khẩu/i), {
      target: { value: "Password123!" },
    });

    fireEvent.click(screen.getByRole("button", { name: /Hoàn tất đăng ký Nhà tuyển dụng/i }));

    expect(
      screen.getByText(/Tài khoản đang đăng nhập \(sinhvien@gmail\.com\) không trùng với email đăng ký/i)
    ).toBeInTheDocument();
    expect(authService.registerEmployer).not.toHaveBeenCalled();
  });
  test("failed consultation keeps the form for retry and confirms only after delivery", async () => {
    authService.submitEmployerInquiry.mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({ success: true, message: "Đã gửi yêu cầu thử nghiệm" });
    const { container } = renderAtRoute("/nha-tuyen-dung/lien-he");
    await screen.findByRole("option", { name: "Hà Nội" });
    const field = id => container.querySelector("#contact-" + id);
    const fill = (id, value) => fireEvent.change(field(id), { target: { value } });
    fill("fullName", "Nguyễn An");
    fill("email", "test@example.test");
    fill("phone", "0901234567");
    fill("province", "Hà Nội");
    fill("inquiry", field("inquiry").options[1].value);
    fireEvent.submit(field("fullName").form);
    expect(await screen.findByText(/Chưa gửi được yêu cầu tư vấn/)).toBeInTheDocument();
    expect(field("fullName")).toHaveValue("Nguyễn An");
    fireEvent.submit(field("fullName").form);
    expect(await screen.findByText("Đã gửi yêu cầu thử nghiệm")).toBeInTheDocument();
    expect(field("fullName")).toHaveValue("");
  });

});
