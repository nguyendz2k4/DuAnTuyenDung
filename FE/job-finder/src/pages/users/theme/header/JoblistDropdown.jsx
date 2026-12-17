import { Link } from "react-router-dom";
import { FiChevronRight } from "react-icons/fi";
import useJobCategories from "../../../../hooks/useJobCategories";
import { ROUTES } from "../../../../utils/router";
import "./JoblistDropdown.scss";

export default function JoblistDropdown({ onClose }) {
    const { categories, loading, error } = useJobCategories();
    return (
        <nav className="joblist-dropdown" aria-label="Danh mục nghề">
            {loading && <p>Đang tải danh mục…</p>}
            {error && <p>Chưa tải được danh mục. Vui lòng thử lại.</p>}
            {categories.map(category => (
                <Link key={category.id} to={`${ROUTES.USER.HOME}?category_id=${category.id}`} onClick={onClose}>
                    {category.name} <FiChevronRight />
                </Link>
            ))}
            <Link to={ROUTES.USER.HOME} onClick={onClose}>Xem tất cả việc làm <FiChevronRight /></Link>
        </nav>
    );
}
