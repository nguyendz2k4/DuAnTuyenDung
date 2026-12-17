import { memo, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { FiArrowDown, FiChevronDown, FiFilter, FiX } from "react-icons/fi";
import Pagination from "../../../components/common/Pagination";
import JobCard from "../../../components/common/JobCard";
import { useFavorite } from "../../../context/FavoriteContext";
import useJobCategories from "../../../hooks/useJobCategories";
import jobService from "../../../services/jobService";
import { mapJobCardData } from "../../../utils/jobMappers";
import {
  FILTER_TYPES, LOCATIONS, SALARY_OPTIONS, EXP_OPTIONS, EDUCATION_VALUES, DEFAULT_PAGE_SIZE,
} from "../../../utils/constants";
import { IndustryExplorer, EmployerExplorer, CareerResources } from "./JobDiscovery";
import "./style.scss";

const FILTERS = [
  { key: "location", options: LOCATIONS },
  { key: "salary", options: SALARY_OPTIONS },
  { key: "experience", options: EXP_OPTIONS },
  { key: "category_id" },
];

function HomePage() {
  const { toggleFavorite, isFavorite } = useFavorite();
  const { categories, loading: loadingCategories, error: categoryError } = useJobCategories();
  const [params, setParams] = useSearchParams();
  const search = params.get("search")?.trim() || "";
  const filter = FILTERS.find(f => params.has(f.key)) || FILTERS[0];
  const selected = params.get(filter.key) || "";
  const page = Math.max(1, parseInt(params.get("page"), 10) || 1);
  const [result, setResult] = useState({ jobs: [], pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const hasFilters = Boolean(selected || search);

  useEffect(() => {
    let current = true;
    async function loadJobs() {
      setLoading(true);
      setError(false);
      try {
        const key = filter.key === "experience" && EDUCATION_VALUES.includes(selected)
          ? "education" : filter.key;
        const res = await jobService.getJobs({
          page, limit: DEFAULT_PAGE_SIZE,
          ...(search && { search }),
          ...(selected && { [key]: selected }),
        });
        if (!current) return;
        if (!res?.success) throw new Error();
        setResult({
          jobs: res.data.map(mapJobCardData),
          pages: res.pagination?.totalPages || 1,
          total: res.pagination?.totalJobs ?? res.data.length,
        });
      } catch {
        if (current) setError(true);
      } finally {
        if (current) setLoading(false);
      }
    }
    loadJobs();
    return () => { current = false; };
  }, [page, search, filter, selected, retry]);

  function chooseFilter(key, value = "") {
    setParams({ ...(search && { search }), [key]: value });
  }

  function changePage(number) {
    const next = new URLSearchParams(params);
    next.set("page", String(number));
    setParams(next);
  }

  return (
    <div className="job-section">
      <section id="viec-lam" aria-labelledby="job-results-title">
        <div className="home-heading">
          <h1 id="job-results-title">
            {hasFilters ? "Kết quả tìm kiếm" : "Việc làm tốt nhất"}
            {!loading && !error && <span className="result-count">{result.total} việc làm</span>}
          </h1>
          <nav className="home-jumps" aria-label="Khám phá việc làm">
            {categories.length > 0 && <a href="#nganh-nghe">Ngành nghề <FiArrowDown /></a>}
            <a href="#doanh-nghiep">Doanh nghiệp <FiArrowDown /></a>
            <a href="#cam-nang">Cẩm nang <FiArrowDown /></a>
          </nav>
        </div>
        <div className="job-filters">
          <label className="filter-select">
            <FiFilter />
            <select aria-label="Lọc theo" value={filter.key} onChange={e => chooseFilter(e.target.value)}>
              {FILTERS.map((f, i) => <option value={f.key} key={f.key}>{FILTER_TYPES[i]}</option>)}
            </select>
            <FiChevronDown />
          </label>
          {filter.options ? (
            <div className="filter-options">
              {filter.options.map((option, index) => {
                const value = index === 0 ? "" : option;
                return (
                  <button key={option} type="button" aria-pressed={selected === value}
                    onClick={() => chooseFilter(filter.key, value)}>{value || "Tất cả"}</button>
                );
              })}
            </div>
          ) : (
            <label className="filter-select filter-industry">
              <select aria-label="Chọn ngành nghề" value={selected}
                disabled={loadingCategories || categoryError} onChange={e => chooseFilter(filter.key, e.target.value)}>
                <option value="">{loadingCategories ? "Đang tải…" : categoryError ? "Chưa tải được ngành nghề" : "Tất cả ngành nghề"}</option>
                {categories.map(c => <option value={c.id} key={c.id}>{c.name}</option>)}
              </select>
              <FiChevronDown />
            </label>
          )}
          {hasFilters && <button type="button" className="filter-clear" onClick={() => setParams({})}><FiX /> Bỏ lọc</button>}
        </div>
        {search && <p className="search-summary">Từ khóa <strong>“{search}”</strong></p>}
        {loading ? (
          <div className="loading-container" role="status" aria-label="Đang tải việc làm"><div className="loading-spinner" /></div>
        ) : error || !result.jobs.length ? (
          <div className="job-empty" role="status">
            <p>{error ? "Không thể tải danh sách việc làm." : "Chưa có việc làm phù hợp với lựa chọn này."}</p>
            {error ? <button onClick={() => setRetry(n => n + 1)}>Thử lại</button>
              : <button onClick={() => setParams({})}>Xem tất cả việc làm</button>}
          </div>
        ) : (
          <>
            <div className="job-list">
              {result.jobs.map(job => <JobCard key={job.id} job={job}
                isLiked={isFavorite(job.id)} onToggleLike={toggleFavorite} />)}
            </div>
            {result.pages > 1 && <Pagination currentPage={page} totalPages={result.pages}
              onPageChange={changePage} color="#6366f1" />}
          </>
        )}
      </section>
      <IndustryExplorer categories={categories} onChoose={id => setParams({ category_id: id })} />
      <EmployerExplorer />
      <CareerResources />
    </div>
  );
}

export default memo(HomePage);
