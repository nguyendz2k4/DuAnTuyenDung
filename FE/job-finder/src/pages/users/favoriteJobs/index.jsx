import { useEffect, useState } from "react";
import { useFavorite } from "../../../context/FavoriteContext";
import { Link } from "react-router-dom";
import JobCard from "../../../components/common/JobCard";
import api from "../../../services/api";
import { mapJobCardData } from "../../../utils/jobMappers";
import { ROUTES } from "../../../utils/router";
import "./style.scss";

const FavoriteJobs = () => {
    const { favorites, toggleFavorite } = useFavorite();
    const [favoriteJobsList, setFavoriteJobsList] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchFavoriteJobs = async () => {
            // Nếu danh sách ID rỗng thì dừng luôn
            if (favorites.length === 0) {
                setFavoriteJobsList([]);
                setLoading(false);
                return;
            }

            try {
                const res = await api.get('/favorites');

                if (res?.success) {
                    const favoriteIds = new Set(favorites);
                    const filtered = res.data
                        .filter(job => favoriteIds.has(job.jobId))
                        .map(mapJobCardData);
                    setFavoriteJobsList(filtered);
                }
            } catch (err) {
                console.error("Lỗi khi tải danh sách yêu thích:", err);
            } finally {
                setLoading(false);
            }
        };

        fetchFavoriteJobs();
    }, [favorites]); 

    if (loading) {
        return (
            <div className="favorite-jobs-page">
                <div className="loading-container">
                    <div className="loading-spinner"></div>
                </div>
            </div>
        );
    }

    return (
        <div className="favorite-jobs-page">
            <h1 className="page-title">Việc làm đã lưu ({favorites.length})</h1>

            {favoriteJobsList.length === 0 ? (
                <div className="empty-state">
                    <p>Bạn chưa lưu việc làm nào hoặc bài đăng đã bị xóa.</p>
                    <Link to={ROUTES.USER.HOME} className="back-home-btn">
                        Về trang chủ
                    </Link>
                </div>
            ) : (
                <div className="job-list">
                    {favoriteJobsList.map((job, index) => (
                        <JobCard
                            key={job.id}
                            job={job}
                            isLiked={true}
                            onToggleLike={toggleFavorite}
                            animationDelay={`${index * 0.08}s`}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export default FavoriteJobs;
