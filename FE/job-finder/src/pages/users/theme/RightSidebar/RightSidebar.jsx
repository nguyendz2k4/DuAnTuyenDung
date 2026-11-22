import { useState } from "react";
import { FiHeart, FiUserPlus, FiShield, FiMessageSquare, FiHeadphones } from "react-icons/fi";
import { useNavigate } from "react-router-dom";
import { useFavorite } from "../../../../context/FavoriteContext";
import SupportPopup from "./SupportPopup";
import FeedbackPopup from "./FeedbackPopup";

import "./style.scss";

export default function RightSidebar() {
    const [showSupport, setShowSupport] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const favoriteContext = useFavorite();
    const favoriteCount = favoriteContext?.favoriteCount || 0;
    const navigate = useNavigate();

    const handleHeartClick = () => {
        navigate("/favorite-jobs");
    };

    return (
        <>
            <div className="right-sidebar">
                <div className="icon-group">
                    <div
                        className="icon-item-wrapper"
                        onClick={handleHeartClick}
                        title="Việc làm đã lưu"
                    >
                        <div
                            className="icon-item"
                            {...(favoriteCount > 0 ? { "data-badge": favoriteCount } : {})}
                        >
                            <FiHeart />
                            {favoriteCount > 0 && (
                                <span className="badge">{favoriteCount}</span>
                            )}
                        </div>
                    </div>

                    <a href="/suggest-friends" className="icon-item" title="Giới thiệu bạn bè">
                        <FiUserPlus />
                    </a>
                    <a href="/security" className="icon-item" title="Bảo mật tài khoản">
                        <FiShield />
                    </a>
                </div>

                <div className="bottom-group">
                    <div
                        className="text-item"
                        onClick={() => setShowFeedback(true)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setShowFeedback(true)}
                    >
                        <div className="icon-wrapper">
                            <FiMessageSquare />
                        </div>
                        <span className="label">Góp ý</span>
                    </div>

                    <div
                        className="text-item"
                        onClick={() => setShowSupport(true)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => e.key === "Enter" && setShowSupport(true)}
                    >
                        <div className="icon-wrapper">
                            <FiHeadphones />
                        </div>
                        <span className="label">Hỗ trợ</span>
                    </div>
                </div>
            </div>

            {/* POPUP GÓP Ý */}
            {showFeedback && (
                <FeedbackPopup onClose={() => setShowFeedback(false)} />
            )}

            {/* POPUP HỖ TRỢ */}
            {showSupport && (
                <SupportPopup onClose={() => setShowSupport(false)} />
            )}
        </>
    );
}
