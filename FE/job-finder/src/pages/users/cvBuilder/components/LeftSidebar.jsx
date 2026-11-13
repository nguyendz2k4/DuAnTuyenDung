import React from "react";
import {
    FiDroplet,
    FiPlusSquare,
    FiGrid,
    FiLayers,
    FiEdit3,
    FiBookOpen,
    FiX,
} from "react-icons/fi";

const TABS = [
    { id: "design", label: "Thiết kế & Font", icon: FiDroplet },
    { id: "sections", label: "Thêm mục", icon: FiPlusSquare },
    { id: "layout", label: "Bố cục", icon: FiGrid },
    { id: "templates", label: "Đổi mẫu CV", icon: FiLayers },
    { id: "ai", label: "Gợi ý viết CV", icon: FiEdit3, badge: "AI" },
    { id: "library", label: "Thư viện CV", icon: FiBookOpen },
];

const LeftSidebar = ({ activeTab, onSelectTab, onCloseDrawer, children }) => {
    return (
        <aside className="studio-left-sidebar">
            {/* Vertical Tab Navigation Bar (Khớp Ảnh 2) */}
            <div className="sidebar-nav-strip">
                {TABS.map((tab) => {
                    const Icon = tab.icon;
                    const isActive = activeTab === tab.id;

                    return (
                        <button
                            key={tab.id}
                            type="button"
                            className={`nav-tab-btn ${isActive ? "active" : ""}`}
                            onClick={() => onSelectTab(tab.id)}
                            title={tab.label}
                        >
                            <div className="tab-icon-wrap">
                                <Icon size={20} />
                                {tab.badge && <span className="tab-mini-badge">{tab.badge}</span>}
                            </div>
                            <span className="tab-label">{tab.label}</span>
                            {isActive && <div className="active-indicator" />}
                        </button>
                    );
                })}
            </div>

            {/* Slide-out Flyout Drawer Panel */}
            {activeTab && (
                <div className="sidebar-drawer-panel">
                    <div className="drawer-header">
                        <h4>{TABS.find((t) => t.id === activeTab)?.label}</h4>
                        <button
                            type="button"
                            className="btn-close-drawer"
                            onClick={onCloseDrawer}
                            title="Đóng bảng điều khiển"
                            aria-label="Đóng"
                        >
                            <FiX size={18} />
                        </button>
                    </div>

                    <div className="drawer-content">{children}</div>
                </div>
            )}
        </aside>
    );
};

export default LeftSidebar;
