import { useState } from "react";
import { FiHeart, FiUserPlus, FiShield, FiMessageSquare, FiHeadphones } from "react-icons/fi";
import { NavLink } from "react-router-dom";
import { useFavorite } from "../../../../context/FavoriteContext";
import { ROUTES } from "../../../../utils/router";
import SupportPopup from "./SupportPopup";
import FeedbackPopup from "./FeedbackPopup";
import "./style.scss";

export default function RightSidebar() {
    const [showSupport, setShowSupport] = useState(false);
    const [showFeedback, setShowFeedback] = useState(false);
    const favoriteCount = useFavorite()?.favoriteCount || 0;

    return (
        <>
            <nav className="right-sidebar" aria-label="Tiện ích nhanh">
                <div className="icon-group">
                    <NavLink to={ROUTES.CANDIDATE.FAVORITE_JOBS} className="icon-item" title="Việc làm đã lưu"
                        aria-label={favoriteCount ? `Việc làm đã lưu (${favoriteCount})` : "Việc làm đã lưu"}>
                        <FiHeart aria-hidden="true" />
                        {favoriteCount > 0 && <span className="favorite-count" aria-hidden="true">{favoriteCount}</span>}
                    </NavLink>
                    <NavLink to="/suggest-friends" className="icon-item" title="Giới thiệu bạn bè" aria-label="Giới thiệu bạn bè">
                        <FiUserPlus aria-hidden="true" />
                    </NavLink>
                    <NavLink to="/security" className="icon-item" title="Bảo mật tài khoản" aria-label="Bảo mật tài khoản">
                        <FiShield aria-hidden="true" />
                    </NavLink>
                </div>
                <div className="bottom-group">
                    <button type="button" className="text-item" aria-expanded={showFeedback} onClick={() => setShowFeedback(true)}>
                        <span className="icon-wrapper"><FiMessageSquare aria-hidden="true" /></span>
                        <span>Góp ý</span>
                    </button>
                    <button type="button" className="text-item" aria-expanded={showSupport} onClick={() => setShowSupport(true)}>
                        <span className="icon-wrapper"><FiHeadphones aria-hidden="true" /></span>
                        <span>Hỗ trợ</span>
                    </button>
                </div>
            </nav>
            {showFeedback && <FeedbackPopup onClose={() => setShowFeedback(false)} />}
            {showSupport && <SupportPopup onClose={() => setShowSupport(false)} />}
        </>
    );
}
