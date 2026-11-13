/**
 * CV AI Service Client SDK
 * Kết nối microservice Python Flask (Gemini AI) và cung cấp Offline Fallback Engine thông minh
 */

const AI_BASE_URL = process.env.REACT_APP_AI_SERVICE_URL || "http://127.0.0.1:5000";
const REQUEST_TIMEOUT_MS = 60000;

// ── Thuật toán Offline Fallback Dự Phòng ──────────────────────────────────────
export const simulateOfflineImproveText = (text, options = {}) => {
    if (!text || typeof text !== "string" || text.trim() === "") {
        return {
            status: "error",
            message: "Nội dung văn bản không được để trống",
        };
    }
    const cleanText = text.trim();
    const actionVerbsVi = [
        "Chủ trì",
        "Thiết kế và triển khai",
        "Tối ưu hóa",
        "Dẫn dắt",
        "Xây dựng và phát triển",
    ];
    const verb = actionVerbsVi[Math.floor(Math.random() * actionVerbsVi.length)] || "Tối ưu hóa";
    const lowerFirst = cleanText.charAt(0).toLowerCase() + cleanText.slice(1);

    return {
        status: "success",
        isOfflineFallback: true,
        data: {
            original_text: cleanText,
            improved_text: `${verb} ${lowerFirst}, nâng cao hiệu suất và chất lượng sản phẩm.`,
            suggestions: [
                "Bổ sung số liệu định lượng (%, số lượng người dùng).",
                "Sử dụng động từ hành động mạnh ở đầu câu.",
            ],
            keywords_added: ["tối ưu", "hiệu suất", "chất lượng"],
            explanation: "Tự động tinh chỉnh câu văn chuyên nghiệp hơn theo chuẩn ATS.",
        },
    };
};

export const simulateOfflineAnalyzeCv = (cvData = {}) => {
    const skillsCount = cvData?.data?.skills?.length || 0;
    const expCount = cvData?.data?.experience?.length || 0;
    const eduCount = cvData?.data?.education?.length || 0;

    let score = 50;
    if (skillsCount >= 5) score += 20;
    if (expCount >= 2) score += 20;
    if (eduCount >= 1) score += 10;
    score = Math.min(100, score);

    return {
        status: "success",
        isOfflineFallback: true,
        analysis: {
            cv_score: score,
            score_breakdown: {
                layout: 90,
                keywords: skillsCount >= 5 ? 85 : 60,
                completeness: 80,
            },
            improved_summary:
                "Chuyên viên giàu nhiệt huyết với nền tảng vững chắc và khả năng thích ứng cao, cam kết đóng góp giá trị bền vững cho doanh nghiệp.",
            missing_skills: [
                "Agile / Scrum",
                "CI/CD Pipeline",
                "Unit Testing",
                "Design Systems",
            ],
            strengths: ["Kinh nghiệm thực chiến rõ ràng", "Kỹ năng chuyên môn đa dạng"],
            overall_feedback:
                "CV trình bày mạch lạc, bổ sung thêm chỉ số đo lường hiệu quả sẽ giúp CV nổi bật hơn.",
        },
    };
};

/**
 * Gọi API kiểm tra sức khỏe dịch vụ AI
 */
export const checkHealth = async () => {
    let timeoutId;
    try {
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), 3000);
        const res = await fetch(`${AI_BASE_URL}/health`, { signal: controller.signal });
        clearTimeout(timeoutId);
        if (res.ok) {
            return await res.json();
        }
        return { status: "unhealthy", service: "cv-ai-service" };
    } catch {
        return { status: "offline", service: "cv-ai-service" };
    } finally {
        clearTimeout(timeoutId);
    }
};

/**
 * Tinh chỉnh câu chữ văn phong CV bằng AI hoặc Offline Heuristics
 */
export const improveText = async (input, options = {}) => {
    let payload = {};
    if (typeof input === "string") {
        payload = { text: input, ...options };
    } else if (input && typeof input === "object") {
        payload = { ...input, ...options };
    }

    const rawText = payload.text || "";
    if (typeof rawText !== "string" || rawText.trim() === "") {
        return {
            status: "error",
            message: "Nội dung văn bản không được để trống",
        };
    }

    let timeoutId;
    try {
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        const response = await fetch(`${AI_BASE_URL}/api/ai/improve-text`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                text: rawText.trim(),
                context: payload.context || "kinh nghiệm",
                tone: payload.tone || "professional",
                targetRole: payload.targetRole || "",
                language: payload.language,
            }),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();
            return data;
        }
        // Khi server lỗi HTTP (500, 404...) -> chuyển sang fallback
        return simulateOfflineImproveText(rawText, options);
    } catch {
        // Timeout hoặc mất mạng -> kích hoạt fallback offline ngay lập tức
        return simulateOfflineImproveText(rawText, options);
    } finally {
        clearTimeout(timeoutId);
    }
};

/**
 * Phân tích toàn diện CV, chấm điểm và gợi ý cải thiện
 */
export const analyzeCv = async (cvData) => {
    let timeoutId;
    try {
        const controller = new AbortController();
        timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

        // Send the Studio document so language, optional sections and visibility
        // reach Python. Omit the avatar without mutating the editor's draft.
        let payload = cvData;
        if (cvData?.data) {
            const personal = { ...cvData.data.personal };
            delete personal.avatar;
            payload = {
                data: { ...cvData.data, personal },
                settings: {
                    cvLanguage: cvData.settings?.cvLanguage,
                    visibleSections: cvData.settings?.visibleSections,
                },
            };
        }

        const response = await fetch(`${AI_BASE_URL}/api/process-cv`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
            },
            body: JSON.stringify(payload),
            signal: controller.signal,
        });

        clearTimeout(timeoutId);

        if (response.ok) {
            const data = await response.json();
            return data;
        }
        return simulateOfflineAnalyzeCv(cvData);
    } catch {
        return simulateOfflineAnalyzeCv(cvData);
    } finally {
        clearTimeout(timeoutId);
    }
};

const cvAiService = {
    improveText,
    analyzeCv,
    checkHealth,
    simulateOfflineImproveText,
    simulateOfflineAnalyzeCv,
};

export default cvAiService;
