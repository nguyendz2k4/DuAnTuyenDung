import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ApplyModal from "./ApplyModal";
import applicationService from "../../services/applicationService";

jest.mock("../../context/AuthContext", () => ({ useAuth: () => ({ user: { id: 3 } }) }));
jest.mock("../../services/applicationService", () => ({
    screeningQuestions: jest.fn(),
    applyJob: jest.fn(),
}));

test("submits a negative knockout answer and zero experience for the selected job", async () => {
    const alert = jest.spyOn(window, "alert").mockImplementation(() => {});
    try {
        applicationService.screeningQuestions.mockResolvedValue({
            questions: [{ key: "onsite", label: "Làm tại văn phòng?" }], askExperience: true, askSalary: true,
        });
        applicationService.applyJob.mockResolvedValue({ success: true });
        const close = jest.fn();
        const { container } = render(<ApplyModal open job={{ jobId: 5, title: "Kỹ sư", location: "Hà Nội" }} onClose={close} />);
        expect(screen.getByRole("button", { name: "Nộp hồ sơ ứng tuyển" })).toBeDisabled();
        const onsite = await screen.findByLabelText(/Làm tại văn phòng/);
        fireEvent.change(onsite, { target: { value: "false" } });
        fireEvent.change(screen.getByLabelText(/Số năm kinh nghiệm/), { target: { value: "0" } });
        fireEvent.change(screen.getByLabelText(/Lương mong muốn/), { target: { value: "15000000" } });
        for (const [name, value] of Object.entries({
            full_name: "Demo", email: "demo@example.test", phone: "0900000000", location: "Hà Nội",
        })) fireEvent.change(container.querySelector(`[name="${name}"]`), { target: { value } });
        fireEvent.change(container.querySelector("input[type=file]"), {
            target: { files: [new File(["test"], "fixture.pdf", { type: "application/pdf" })] },
        });
        fireEvent.click(screen.getByRole("button", { name: "Nộp hồ sơ ứng tuyển" }));
        await waitFor(() => expect(close).toHaveBeenCalledTimes(1));
        const body = applicationService.applyJob.mock.calls[0][0];
        expect(body.get("job_id")).toBe("5");
        expect(JSON.parse(body.get("screening_answers"))).toEqual({
            questions: { onsite: false }, labels: { onsite: "Làm tại văn phòng?" }, salary: 15000000, years: 0,
        });
    } finally { alert.mockRestore(); }
});
