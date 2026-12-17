import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import HomePage from "./index";
import Header from "../theme/header";
import jobService from "../../../services/jobService";
import articleService from "../../../services/articleService";

jest.mock("../../../context/AuthContext", () => ({ useAuth: () => ({ user: null }) }));
jest.mock("../../../context/FavoriteContext", () => ({ useFavorite: () => ({ isFavorite: () => false }) }));
jest.mock("../../../services/jobService", () => ({
  getCategories: jest.fn(), getCompanies: jest.fn(), getJobs: jest.fn(),
}));
jest.mock("../../../services/articleService", () => ({ getArticles: jest.fn() }));

const companies = [
  { employerId: 1, companyName: "ABC", jobCount: 3 },
  { employerId: 2, companyName: "XYZ", jobCount: 1 },
];
const first = { jobId: 21, employerId: 1, title: "Kỹ sư mạng", companyName: "ABC", isPro: true };
const other = { jobId: 22, employerId: 2, title: "Nhân viên bán hàng", companyName: "XYZ" };

function renderHome(path = "/") {
  render(<MemoryRouter initialEntries={[path]}><Header /><HomePage /></MemoryRouter>);
}

beforeEach(() => {
  jobService.getCategories.mockResolvedValue({ data: [
    { category_id: 42, name: "Kỹ thuật / Cơ khí / Điện - Điện tử" },
    ...Array.from({ length: 8 }, (_, index) => ({ category_id: index + 1, name: "Ngành " + index })),
  ] });
  jobService.getCompanies.mockResolvedValue(companies);
  jobService.getJobs.mockResolvedValue({ success: true, data: [first, other], pagination: { totalJobs: 2, totalPages: 1 } });
  articleService.getArticles.mockResolvedValue({ data: [
    { title: "Chuẩn bị phỏng vấn", categoryName: "Tìm việc", slug: "phong-van" },
  ] });
});

test("expands the live industries, filters by ID from page one, and clears the filter", async () => {
  renderHome("/?page=2&location=Hà+Nội");
  fireEvent.click(await screen.findByRole("button", { name: "Tất cả 9 ngành" }));
  expect(screen.getByRole("button", { name: "Ngành 7" })).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: /Kỹ thuật Cơ khí/ }));
  expect(await screen.findByRole("combobox", { name: "Chọn ngành nghề" })).toHaveValue("42");
  expect(jobService.getJobs).toHaveBeenCalledWith({ category_id: "42", page: 1, limit: 12 });
  fireEvent.click(screen.getByRole("button", { name: "Bỏ lọc" }));
  expect(await screen.findByRole("heading", { name: /Việc làm tốt nhất 2 việc làm/ })).toBeInTheDocument();
});

test("company browser shows only the selected employer's jobs with the right PRO label and detail link", async () => {
  renderHome();
  const panel = within(await screen.findByRole("region", { name: "Doanh nghiệp tuyển dụng" }));
  expect(await panel.findByRole("link", { name: /Kỹ sư mạng/ })).toHaveAttribute("href", "/job/21");
  expect(panel.getByText("PRO")).toBeInTheDocument();
  expect(panel.queryByText(other.title)).not.toBeInTheDocument();
  fireEvent.click(panel.getByRole("button", { name: /XYZ/ }));
  expect(await panel.findByRole("link", { name: /Nhân viên bán hàng/ })).toHaveAttribute("href", "/job/22");
  expect(panel.queryByText("PRO")).not.toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Chuẩn bị phỏng vấn/ })).toHaveAttribute("href", "/cam-nang/bai-viet/phong-van");
  expect(screen.getByRole("link", { name: "Khám phá mẫu CV" })).toHaveAttribute("href", "/cv/templates");
});

test("search via the header supports accented text and can be combined with a location", async () => {
  renderHome();
  const search = screen.getByRole("textbox", { name: "Vị trí tuyển dụng, tên công ty" });
  fireEvent.change(search, { target: { value: "  Kỹ sư C++  " } });
  fireEvent.click(screen.getByRole("button", { name: "Tìm kiếm" }));
  expect(await screen.findByText("“Kỹ sư C++”")).toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "Hà Nội" }));
  expect(await screen.findByRole("heading", { name: /Kết quả tìm kiếm 2 việc làm/ })).toBeInTheDocument();
  expect(jobService.getJobs).toHaveBeenCalledWith({ search: "Kỹ sư C++", location: "Hà Nội", page: 1, limit: 12 });
  fireEvent.click(screen.getByRole("button", { name: "Danh mục nghề" }));
  fireEvent.click(await screen.findByRole("link", { name: "Kỹ thuật / Cơ khí / Điện - Điện tử" }));
  expect(await screen.findByRole("combobox", { name: "Chọn ngành nghề" })).toHaveValue("42");
  expect(search).toHaveValue("");
});
