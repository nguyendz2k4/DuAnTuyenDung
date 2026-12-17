import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  FiArrowRight, FiArrowUpRight, FiBookOpen, FiBox, FiBriefcase, FiChevronDown,
  FiChevronRight, FiCpu, FiDollarSign, FiHeadphones, FiHeart, FiHome, FiMapPin,
  FiMonitor, FiPenTool, FiPieChart, FiSettings, FiShoppingBag, FiSpeaker,
  FiTruck, FiUsers, FiCoffee, FiTool, FiFileText,
} from "react-icons/fi";
import jobService from "../../../services/jobService";
import articleService from "../../../services/articleService";
import { getImageUrl, resolveImageUrl } from "../../../utils/imageUtils";
import { ROUTES } from "../../../utils/router";
import careerImage from "../login/career-still-life.webp";

const industryStyles = [
  ["Công nghệ thông tin", FiMonitor, "Phần mềm, dữ liệu, AI"],
  ["Kinh doanh", FiShoppingBag, "Bán hàng, phát triển thị trường"],
  ["Marketing", FiSpeaker, "Truyền thông, quảng cáo"],
  ["Kỹ thuật", FiCpu, "Cơ khí, điện và điện tử"],
  ["Tài chính", FiPieChart, "Ngân hàng, đầu tư"],
  ["Nhân sự", FiUsers, "Hành chính, pháp chế"],
  ["Kế toán", FiDollarSign, "Kiểm toán, thuế"],
  ["Logistics", FiTruck, "Kho vận, xuất nhập khẩu"],
  ["Thiết kế", FiPenTool, "Đồ họa, UI/UX"],
  ["Sản xuất", FiSettings, "Vận hành, quản lý chất lượng"],
  ["Giáo dục", FiBookOpen, "Đào tạo, ngoại ngữ"],
  ["Chăm sóc khách hàng", FiHeadphones, "Tư vấn, hỗ trợ khách hàng"],
  ["Bất động sản", FiHome, "Tư vấn, môi giới"],
  ["Xây dựng", FiTool, "Kiến trúc, nội thất"],
  ["Y tế", FiHeart, "Dược phẩm, chăm sóc sức khỏe"],
  ["Nhà hàng", FiCoffee, "Khách sạn, du lịch"],
];

export function IndustryExplorer({ categories, onChoose }) {
  const [expanded, setExpanded] = useState(false);
  if (!categories.length) return null;
  const items = categories.map(category => {
    const rank = industryStyles.findIndex(([name]) => category.name.startsWith(name));
    const [label, Icon, detail] = industryStyles[rank] || [category.name, FiBox, category.description];
    return { ...category, rank: rank < 0 ? industryStyles.length : rank, label, Icon, detail };
  }).sort((a, b) => a.rank - b.rank);

  return (
    <section id="nganh-nghe" className="discovery" aria-labelledby="industry-title">
      <div className="home-heading">
        <h2 id="industry-title">Khám phá theo ngành nghề</h2>
        {items.length > 8 && (
          <button className="home-action" aria-expanded={expanded} aria-controls="industries"
            onClick={() => setExpanded(!expanded)}>
            {expanded ? "Thu gọn" : `Tất cả ${items.length} ngành`} <FiChevronDown />
          </button>
        )}
      </div>
      <div className="industry-list" id="industries">
        {items.slice(0, expanded ? items.length : 8).map(({ id, name, label, Icon, detail }) => (
          <button type="button" key={id} onClick={() => onChoose(id)} title={name}>
            <span className="industry-symbol"><Icon aria-hidden="true" /></span>
            <FiArrowUpRight className="industry-open" aria-hidden="true" />
            <strong>{label}</strong>
            <span className="industry-detail">{detail}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function CompanyLogo({ company }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="employer-logo">
      {company.companyLogo && !broken
        ? <img src={getImageUrl(company.companyLogo)} alt="" onError={() => setBroken(true)} />
        : <FiBriefcase />}
    </span>
  );
}

function EmployerOpenings({ company }) {
  const [openings, setOpenings] = useState(null);
  const [error, setError] = useState(false);
  const [page, setPage] = useState(1);
  const [more, setMore] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const res = await jobService.getJobs({ search: company.companyName, page, limit: 10 });
        if (!active) return;
        if (!res?.success) throw new Error();
        // The search endpoint also matches descriptions and tags from other companies.
        const jobs = res.data.filter(job => job.employerId === company.employerId);
        setOpenings(previous => page === 1 ? jobs : [...previous, ...jobs]);
        setMore(page < res.pagination?.totalPages);
      } catch {
        if (active) setError(true);
      }
    }
    load();
    return () => { active = false; };
  }, [company, page]);

  return (
    <div id="company-openings" className="employer-openings" aria-live="polite">
      <div className="employer-cover">
        <CompanyLogo company={company} />
        <h3>{company.companyName}</h3>
      </div>
      <div className="employer-vacancies">
        {openings?.map(job => (
          <Link key={job.jobId} to={`/job/${job.jobId}`}>
            <strong>{job.isPro && <small>PRO</small>}{job.title}</strong>
            <span><FiMapPin />{job.location || "Đang cập nhật"} <b>{job.salaryRange || "Thỏa thuận"}</b></span>
            <FiArrowUpRight className="opening-arrow" />
          </Link>
        ))}
        {error ? <p>Chưa tải được tin tuyển dụng của công ty.</p>
          : !openings ? <p>Đang tải việc làm…</p>
          : !openings.length && !more && <p>Hiện công ty chưa có vị trí mở tuyển.</p>}
        {more && <button className="home-action" onClick={() => { setMore(false); setPage(page + 1); }}>Xem thêm việc làm <FiChevronDown /></button>}
      </div>
    </div>
  );
}

export function EmployerExplorer() {
  const [companies, setCompanies] = useState(null);
  const [chosen, setChosen] = useState(null);
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const data = await jobService.getCompanies();
        if (active) setCompanies(data.filter(c => c.companyName && c.jobCount > 0).sort((a, b) => b.jobCount - a.jobCount));
      } catch {
        if (active) setCompanies([]);
      }
    }
    load();
    return () => { active = false; };
  }, [reload]);

  const selected = chosen || companies?.[0];
  return (
    <section id="doanh-nghiep" className="discovery" aria-labelledby="companies-title">
      <div className="home-heading">
        <h2 id="companies-title">Doanh nghiệp tuyển dụng</h2>
      </div>
      {selected ? (
        <div className="employer-showcase">
          <div className="employer-choices" role="group" aria-label="Chọn doanh nghiệp">
            {companies.map(company => (
              <button type="button" key={company.employerId}
                aria-pressed={selected.employerId === company.employerId}
                title={company.companyName} aria-controls="company-openings" onClick={() => setChosen(company)}>
                <CompanyLogo company={company} />
                <span className="employer-info">
                  <strong>{company.companyName}</strong>
                  <span>{company.jobCount} tin đã đăng</span>
                </span>
                <FiChevronRight />
              </button>
            ))}
          </div>
          <EmployerOpenings key={selected.employerId} company={selected} />
        </div>
      ) : companies ? (
        <div className="job-empty">
          <p>Chưa có danh sách doanh nghiệp.</p>
          <button onClick={() => { setCompanies(null); setReload(n => n + 1); }}>Tải lại</button>
        </div>
      ) : <p>Đang tải doanh nghiệp…</p>}
    </section>
  );
}

function ArticleImage({ src }) {
  const [broken, setBroken] = useState(false);
  return (
    <span className="guide-image">
      {src && !broken ? <img alt="" loading="lazy" src={resolveImageUrl(src)} onError={() => setBroken(true)} />
        : <FiBookOpen />}
    </span>
  );
}

export function CareerResources() {
  const [articles, setArticles] = useState([]);
  useEffect(() => {
    let active = true;
    articleService.getArticles({ pageSize: 3 }).then(({ data }) => {
      if (active) setArticles(data.filter(item => item.title && item.slug).slice(0, 3));
    });
    return () => { active = false; };
  }, []);

  return (
    <section id="cam-nang" aria-labelledby="guide-title" className="discovery home-resources">
      <div className="cv-feature">
        <img src={careerImage} alt="" loading="lazy" />
        <div>
          <h2>Tạo CV chuyên nghiệp</h2>
          <p>Chọn mẫu CV và làm nổi bật những kỹ năng phù hợp với vị trí bạn muốn ứng tuyển.</p>
          <Link to={ROUTES.CV.TEMPLATES}><FiFileText /> Khám phá mẫu CV <FiArrowRight /></Link>
        </div>
      </div>
      <div className="guide-list">
        <div className="home-heading">
          <h2 id="guide-title">Cẩm nang nghề nghiệp</h2>
          <Link className="home-action" to={ROUTES.HANDBOOK.HOME}>Xem tất cả <FiArrowRight /></Link>
        </div>
        {articles.map(article => (
          <Link className="guide-item" key={article.slug} to={ROUTES.HANDBOOK.DETAIL.replace(":slug", article.slug)}>
            <ArticleImage src={article.thumbnailUrl} />
            <span>
              <small>{article.categoryName}</small>
              <strong>{article.title}</strong>
            </span>
            <FiArrowUpRight />
          </Link>
        ))}
      </div>
    </section>
  );
}
