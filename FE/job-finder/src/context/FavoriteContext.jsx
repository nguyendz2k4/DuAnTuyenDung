import { createContext, useContext, useState, useEffect, useRef, useCallback, useMemo } from "react";
import { useAuth } from "./AuthContext";
import api from "../services/api";

const FavoriteContext = createContext();
export const useFavorite = () => useContext(FavoriteContext);
export const FavoriteProvider = ({ children }) => {
  const { user, token } = useAuth();
  const [favorites, setFavorites] = useState([]);
  const pending = useRef(new Set());
  const userId = user?.id;
  const candidate = (user?.role || "").toLowerCase() === "jobseeker";
  useEffect(() => {
    let active = true;
    setFavorites([]);
    if (token && candidate) {
      api.get('/favorites', { headers: { Authorization: `Bearer ${token}` } })
        .then(res => { if (active) setFavorites(res.data.map(job => job.jobId)); })
        .catch(() => { if (active) setFavorites([]); });
    }
    return () => { active = false; };
  }, [userId, token, candidate]);
  const favoriteIds = useMemo(() => new Set(favorites), [favorites]);
  const toggleFavorite = useCallback(async (jobId) => {
    if (!token || !candidate) { alert('Vui lòng đăng nhập tài khoản ứng viên để lưu việc làm.'); return; }
    const id = Number(jobId);
    if (pending.current.has(id)) return;
    pending.current.add(id);
    try {
      if (favoriteIds.has(id)) {
        await api.delete(`/favorites/${id}`);
        setFavorites(prev => prev.filter(value => value !== id));
      } else {
        await api.put(`/favorites/${id}`);
        setFavorites(prev => [...new Set([...prev, id])]);
      }
    } catch { alert('Không thể cập nhật việc làm đã lưu. Vui lòng thử lại.'); }
    finally { pending.current.delete(id); }
  }, [token, candidate, favoriteIds]);
  const isFavorite = useCallback(id => favoriteIds.has(Number(id)), [favoriteIds]);
  const value = useMemo(() => ({
    favorites,
    toggleFavorite,
    isFavorite,
    favoriteCount: favorites.length,
  }), [favorites, toggleFavorite, isFavorite]);
  return <FavoriteContext.Provider value={value}>{children}</FavoriteContext.Provider>;
};
