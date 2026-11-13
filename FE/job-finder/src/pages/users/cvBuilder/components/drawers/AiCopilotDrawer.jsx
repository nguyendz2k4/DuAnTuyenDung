import React, { useState } from "react";
import { FiCpu, FiCheck, FiPlus, FiAlertCircle, FiRefreshCw } from "react-icons/fi";
import { BsStars } from "react-icons/bs";
import { analyzeCv } from "../../../../../services/cvAiService";

const AiCopilotDrawer = ({ cvData, onApplySummary, onAddSkill }) => {
    const [isLoading, setIsLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState(null);
    const [summaryApplied, setSummaryApplied] = useState(false);
    const [addedSkills, setAddedSkills] = useState({});

    const handleRunAnalysis = async () => {
        setIsLoading(true);
        setSummaryApplied(false);
        try {
            const res = await analyzeCv(cvData);
            if (res && res.analysis) {
                setAnalysisResult(res);
            }
        } catch {
            // Error handling
        } finally {
            setIsLoading(false);
        }
    };

    const handleApplySummaryText = (text) => {
        if (!text) return;
        onApplySummary(text);
        setSummaryApplied(true);
    };

    const handleAddSingleSkill = (skillName) => {
        if (!skillName) return;
        onAddSkill(skillName);
        setAddedSkills((prev) => ({ ...prev, [skillName]: true }));
    };

    const analysis = analysisResult?.analysis;
    const score = analysis?.cv_score || 0;

    return (
        <div className="drawer-ai-copilot">
            {/* Header Action Banner */}
            <div className="ai-banner-card">
                <div className="ai-banner-icon">
                    <BsStars size={24} />
                </div>
                <div className="ai-banner-text">
                    <strong>Trợ lý AI Gemini CV</strong>
                    <p>Phân tích độ hoàn thiện, chấm điểm ATS và đề xuất nội dung tối ưu theo chuẩn quốc tế.</p>
                </div>
            </div>

            <button
                type="button"
                className="btn-trigger-ai"
                onClick={handleRunAnalysis}
                disabled={isLoading}
            >
                {isLoading ? (
                    <>
                        <FiRefreshCw className="spin-icon" size={16} style={{ marginRight: 8 }} />
                        Đang phân tích CV...
                    </>
                ) : (
                    <>
                        <FiCpu size={16} style={{ marginRight: 8 }} />
                        {analysisResult ? "Phân tích lại CV" : "Bắt đầu phân tích CV"}
                    </>
                )}
            </button>

            {analysisResult?.isOfflineFallback && (
                <div className="offline-notice">
                    <FiAlertCircle size={15} style={{ marginRight: 6 }} />
                    <span>Đang sử dụng bộ phân tích dự phòng thông minh (Offline Engine).</span>
                </div>
            )}

            {/* Analysis Results Display */}
            {analysis && (
                <div className="ai-results-container">
                    {/* CV Score Card */}
                    <div className="cv-score-card">
                        <div className="score-header">
                            <span>Điểm đánh giá CV</span>
                            <span className="score-number" style={{ color: score >= 80 ? "#00b14f" : score >= 60 ? "#f59e0b" : "#dc2626" }}>
                                {score} / 100
                            </span>
                        </div>
                        <div className="score-bar-track">
                            <div
                                className="score-bar-fill"
                                style={{
                                    width: `${score}%`,
                                    backgroundColor: score >= 80 ? "#00b14f" : score >= 60 ? "#f59e0b" : "#dc2626",
                                }}
                            />
                        </div>
                        <p className="score-feedback">{analysis.overall_feedback}</p>
                    </div>

                    {/* Improved Summary */}
                    {analysis.improved_summary && (
                        <div className="ai-suggestion-section">
                            <div className="section-title-wrap">
                                <strong>Gợi ý tóm tắt bản thân</strong>
                                <button
                                    type="button"
                                    className={`btn-apply-summary ${summaryApplied ? "applied" : ""}`}
                                    onClick={() => handleApplySummaryText(analysis.improved_summary)}
                                    disabled={summaryApplied}
                                >
                                    {summaryApplied ? (
                                        <>
                                            <FiCheck size={14} style={{ marginRight: 4 }} /> Đã áp dụng
                                        </>
                                    ) : (
                                        "Áp dụng vào CV"
                                    )}
                                </button>
                            </div>
                            <blockquote className="suggested-quote">
                                {analysis.improved_summary}
                            </blockquote>
                        </div>
                    )}

                    {/* Missing Skills */}
                    {analysis.missing_skills && analysis.missing_skills.length > 0 && (
                        <div className="ai-suggestion-section">
                            <div className="section-title-wrap">
                                <strong>Kỹ năng quan trọng nên bổ sung</strong>
                            </div>
                            <p className="skills-hint">Các kỹ năng thường được nhà tuyển dụng tìm kiếm cho vị trí này:</p>

                            <div className="missing-skills-list">
                                {analysis.missing_skills.map((item, idx) => {
                                    const skillName = typeof item === "string" ? item : item.skill;
                                    const isAdded = addedSkills[skillName];

                                    return (
                                        <div key={idx} className="missing-skill-pill">
                                            <span>{skillName}</span>
                                            <button
                                                type="button"
                                                className={`btn-add-skill ${isAdded ? "added" : ""}`}
                                                onClick={() => handleAddSingleSkill(skillName)}
                                                disabled={isAdded}
                                                title="Thêm kỹ năng này vào CV"
                                                aria-label={`Thêm kỹ năng ${skillName}`}
                                            >
                                                {isAdded ? <FiCheck size={13} /> : <FiPlus size={13} />}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    )}

                    {/* Strengths */}
                    {analysis.strengths && analysis.strengths.length > 0 && (
                        <div className="ai-suggestion-section">
                            <strong>Điểm mạnh nổi bật của CV</strong>
                            <ul className="strengths-list">
                                {analysis.strengths.map((st, i) => (
                                    <li key={i}>{st}</li>
                                ))}
                            </ul>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};

export default AiCopilotDrawer;
