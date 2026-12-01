import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import DetailJob, { transformJobData } from "./detailJob";
import jobService from "../../../services/jobService";

import { MemoryRouter, Routes, Route } from "react-router-dom";

function renderJob() {
  return render(<MemoryRouter initialEntries={["/job/10"]}>
    <Routes><Route path="/job/:id" element={<DetailJob />} /></Routes>
  </MemoryRouter>);
}
jest.mock("../../../context/AuthContext", () => ({
  useAuth: () => ({ isAuthenticated: true }),
}));
const mockToggleFavorite = jest.fn();
jest.mock("../../../context/FavoriteContext", () => ({
  useFavorite: () => ({ isFavorite: () => true, toggleFavorite: mockToggleFavorite }),
}));
jest.mock("../../../components/common/ApplyModal", () => () => null);
jest.mock("../../../services/jobService", () => ({ getJobDetail: jest.fn() }));
jest.mock("../../../services/api", () => ({ API_HOST: "http://localhost" }));

test("detail uses real benefits and deadline, and places supplementary summaries in their parent section", async () => {
  jobService.getJobDetail.mockResolvedValue({
    title: "Backend .NET",
    companyName: "Công ty A",
    description: "Viết .NET 8.0\nKiểm thử",
    requirements: "Kinh nghiệm C#",
    benefits: "Thưởng dự án",
    requiredKnowledge: ".NET 8.0",
    requiredSkills: "SQL",
    preferredSkills: "Docker",
    extraBenefits: "Phụ cấp ăn trưa",
    province: "Đà Nẵng",
    location: "Văn phòng Đà Nẵng\nLàm từ xa thứ Sáu",
    workingTime: "8:30–17:30",
    deadline: "2000-01-01",
    workForm: "Hybrid",
    jobType: "Full-time",
    tags: ["Backend"],
    relatedCategories: [{ categoryId: 1, name: "Công nghệ thông tin" }],
  });
  renderJob();
  await screen.findByRole("heading", { name: "Backend .NET" });
  const requirements = screen
    .getByRole("heading", { name: "Yêu cầu ứng viên" })
    .closest("section");
  expect(
    within(requirements).getByRole("heading", { name: "Kiến thức cần có" }),
  ).toBeInTheDocument();
  expect(within(requirements).getByText("Docker")).toBeInTheDocument();
  const benefits = screen
    .getByRole("heading", { name: "Quyền lợi ứng viên" })
    .closest("section");
  expect(within(benefits).getByText("Thưởng dự án")).toBeInTheDocument();
  expect(within(benefits).getByText("Phụ cấp ăn trưa")).toBeInTheDocument();
  expect(
    screen.queryByText("Môi trường làm việc chuyên nghiệp"),
  ).not.toBeInTheDocument();
  expect(
    screen.getAllByRole("button", { name: "Đã hết hạn ứng tuyển" }),
  ).toHaveLength(2);
  screen
    .getAllByRole("button", { name: "Đã hết hạn ứng tuyển" })
    .forEach((button) => expect(button).toBeDisabled());
  const cards = screen.getByRole("complementary").children;
  expect(
    within(cards[2]).getByRole("heading", {
      name: "Danh mục nghề nghiệp liên quan",
    }),
  ).toBeInTheDocument();
  expect(
    within(cards[3]).getByRole("heading", { name: "Bí kíp làm việc an toàn" }),
  ).toBeInTheDocument();
});

test("legacy records have honest empty states and retain existing text", () => {
  const detail = transformJobData({
    title: "Tin cũ",
    description: "Sử dụng Node.js.",
    categoryName: "IT",
  });
  expect(detail.deadlineLabel).toBe("Chưa cập nhật");
  expect(detail.benefits).toBeUndefined();
  expect(detail.description).toBe("Sử dụng Node.js.");
  expect(detail.relatedCategories[0].name).toBe("IT");
});

test("saving retains the main checkout favorite handler", async () => {
  mockToggleFavorite.mockClear();
  jobService.getJobDetail.mockResolvedValue({ title: "Tin được lưu", companyName: "Công ty A" });
  renderJob();
  fireEvent.click(await screen.findByRole("button", { name: "Đã lưu tin" }));
  expect(mockToggleFavorite).toHaveBeenCalledWith(10);
});
