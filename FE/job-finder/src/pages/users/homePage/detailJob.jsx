import { useNavigate, useParams } from "react-router-dom";
import { useState, useEffect } from "react";
import {
  FiDollarSign,
  FiMapPin,
  FiBriefcase,
  FiEye,
  FiClock,
  FiUsers,
  FiGrid,
  FiArrowLeft,
  FiHeart,
  FiAward,
  FiCalendar,
  FiBookOpen,
  FiCompass,
  FiTool,
  FiStar,
  FiGift,
  FiShield,
  FiMonitor,
  FiCheckCircle,
  FiX,
} from "react-icons/fi";
import { useAuth } from "../../../context/AuthContext";
import { useFavorite } from "../../../context/FavoriteContext";
import jobService from "../../../services/jobService";
import { getImageUrl, resolveImageUrl, logo_default } from "../../../utils/imageUtils";
import {
  jobList,
  jobTags,
  jobDate,
  isJobExpired,
} from "../../../utils/jobPostOptions";
import { ROUTES } from "../../../utils/router";
import ApplyModal from "../../../components/common/ApplyModal";
import "./detailJob.scss";

export const transformJobData = (apiJob) => ({
  ...apiJob,
  salary: apiJob.salaryRange || "Thỏa thuận",
  location: apiJob.province || apiJob.location || "Chưa cập nhật",
  workLocations: apiJob.location,
  company: apiJob.companyName || "Chưa cập nhật tên công ty",
  logo: getImageUrl(apiJob.logo || apiJob.companyLogo || apiJob.images),
  companySize: apiJob.companySize || "Chưa cập nhật",
  industry: apiJob.nameIndustry || "Chưa cập nhật",
  address: apiJob.address || "Chưa cập nhật",
  companyWebsite: /^https?:\/\//i.test(apiJob.companyWebsite || "")
    ? apiJob.companyWebsite
    : null,
  deadlineLabel: jobDate(apiJob.deadline),
  createdAtLabel: jobDate(apiJob.createdAt),
  expired: isJobExpired(apiJob.deadline),
  level: apiJob.level || "Chưa cập nhật",
  education: apiJob.education || "Chưa cập nhật",
  quantity: apiJob.quantity ? `${apiJob.quantity} người` : "Chưa cập nhật",
  workFormLabel:
    apiJob.workForm || "Chưa cập nhật",
  jobTypeLabel: apiJob.jobType || "Chưa cập nhật",
  tags: jobTags(apiJob.tags),
  relatedCategories: apiJob.relatedCategories?.length
    ? apiJob.relatedCategories
    : apiJob.categoryName
      ? [{ categoryId: apiJob.categoryId, name: apiJob.categoryName }]
      : [],
  images: (Array.isArray(apiJob.images)
    ? apiJob.images
    : (apiJob.images || "").split(",")
  )
    .filter(Boolean)
    .map(resolveImageUrl),
});

function ContentList({
  value,
  fallback = "Nhà tuyển dụng chưa cập nhật thông tin này.",
}) {
  const items = jobList(value);
  return items.length ? (
    <ul className="job-bullets">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
      ))}
    </ul>
  ) : (
    <p className="job-empty">{fallback}</p>
  );
}
function Summary({ icon: Icon, title, value }) {
  if (!jobList(value).length) return null;
  return (
    <div className="job-summary">
      <h4>
        <Icon aria-hidden="true" />
        {title}
      </h4>
      <ContentList value={value} />
    </div>
  );
}
function Fact({ icon: Icon, label, value }) {
  return (
    <div className="job-fact">
      <span className="job-fact__icon">
        <Icon aria-hidden="true" />
      </span>
      <div>
        <dt>{label}</dt>
        <dd>{value}</dd>
      </div>
    </div>
  );
}

export default function DetailJob() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { isAuthenticated } = useAuth();
  const [selectedImage, setSelectedImage] = useState(null);
  const [openApply, setOpenApply] = useState(false);
  const { isFavorite, toggleFavorite } = useFavorite();
  const isSaved = isFavorite(Number(id));
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    setOpenApply(false);
    setSelectedImage(null);
    jobService
      .getJobDetail(id)
      .then((data) => {
        if (!active) return;
        if (data) setJob(transformJobData(data));
        else setError("Không tìm thấy tin tuyển dụng.");
      })
      .catch(() => {
        if (active) setError("Không thể tải tin tuyển dụng. Vui lòng thử lại.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, retry]);

  useEffect(() => {
    if (!selectedImage) return;
    const close = (event) => {
      if (event.key === "Escape") setSelectedImage(null);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selectedImage]);

  const handleApply = () => {
    if (!job || job.expired) return;
    if (!isAuthenticated) {
      navigate(ROUTES.USER.LOGIN, { state: { redirectTo: `/job/${id}` } });
      return;
    }
    setOpenApply(true);
  };
  if (loading)
    return (
      <div className="detail-job__status" role="status">
        Đang tải thông tin việc làm...
      </div>
    );
  if (error || !job)
    return (
      <div className="detail-job__status" role="alert">
        <p>{error || "Không tìm thấy tin tuyển dụng."}</p>
        <button onClick={() => setRetry((value) => value + 1)}>Thử lại</button>
        <button onClick={() => navigate(-1)}>Quay lại</button>
      </div>
    );

  return (
    <div className="detail-job">
      <button className="detail-job__back" onClick={() => navigate(-1)}>
        <FiArrowLeft /> Quay lại danh sách việc làm
      </button>
      <div className="detail-job__layout">
        <main className="detail-job__content">
          <header className="detail-job__intro">
            <div className="detail-job__eyebrow">
              <span>THÔNG TIN TUYỂN DỤNG</span>
              {job.expired && <span className="job-closed">Đã hết hạn</span>}
            </div>
            <h1>{job.title}</h1>
            <p className="detail-job__company-name">{job.company}</p>
            <div className="job-highlights">
              <div>
                <FiDollarSign />
                <span>
                  Mức lương<strong>{job.salary}</strong>
                </span>
              </div>
              <div>
                <FiMapPin />
                <span>
                  Khu vực<strong>{job.location}</strong>
                </span>
              </div>
              <div>
                <FiBriefcase />
                <span>
                  Loại hình<strong>{job.jobTypeLabel}</strong>
                </span>
              </div>
            </div>
            <div className="job-tags">
              {job.categoryName && (
                <span className="job-tags__category">{job.categoryName}</span>
              )}
              {job.tags.map((tag) => (
                <span key={tag}>{tag}</span>
              ))}
            </div>
            <p className="job-deadline">
              <FiClock /> Hạn ứng tuyển: <strong>{job.deadlineLabel}</strong>
            </p>
            <div className="job-actions">
              <button
                className="job-apply"
                disabled={job.expired}
                onClick={handleApply}
              >
                {job.expired ? "Đã hết hạn ứng tuyển" : "Ứng tuyển ngay"}
              </button>
              <button
                className={`job-save ${isSaved ? "is-saved" : ""}`}
                aria-pressed={isSaved}
                onClick={() => toggleFavorite(Number(id))}
              >
                <FiHeart />
                {isSaved ? "Đã lưu tin" : "Lưu tin"}
              </button>
            </div>
            <div className="job-published">
              <span>
                <FiCalendar /> Ngày đăng: {job.createdAtLabel}
              </span>
              {job.viewCount != null && (
                <span>
                  <FiEye /> {job.viewCount} lượt xem
                </span>
              )}
            </div>
          </header>
          <section className="job-section">
            <h2>Mô tả công việc</h2>
            <ContentList value={job.description} />
          </section>
          <section className="job-section">
            <h2>Yêu cầu ứng viên</h2>
            <ContentList value={job.requirements} />
            <div className="job-summaries">
              <Summary
                icon={FiBookOpen}
                title="Kiến thức cần có"
                value={job.requiredKnowledge}
              />
              <Summary
                icon={FiTool}
                title="Kỹ năng cần có"
                value={job.requiredSkills}
              />
              <Summary
                icon={FiStar}
                title="Kỹ năng nên có"
                value={job.preferredSkills}
              />
            </div>
          </section>
          <section className="job-section">
            <h2>Quyền lợi ứng viên</h2>
            <ContentList value={job.benefits} />
            <Summary
              icon={FiGift}
              title="Quyền lợi bổ sung"
              value={job.extraBenefits}
            />
          </section>
          <section className="job-section">
            <h2>Địa điểm & thời gian làm việc</h2>
            <h3>
              <FiMapPin /> Địa điểm làm việc
            </h3>
            <ContentList value={job.workLocations || job.location} />
            <h3>
              <FiClock /> Thời gian làm việc
            </h3>
            <ContentList value={job.workingTime} />
          </section>
          {!!job.images.length && (
            <section className="job-section">
              <h2>Hình ảnh nơi làm việc</h2>
              <div className="job-gallery">
                {job.images.map((src, index) => (
                  <button
                    key={index}
                    onClick={() => setSelectedImage(src)}
                    aria-label={`Xem ảnh nơi làm việc ${index + 1}`}
                  >
                    <img
                      src={src}
                      alt={`Nơi làm việc ${index + 1}`}
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            </section>
          )}
          <section className="job-section job-section--apply">
            <h2>Cách thức ứng tuyển</h2>
            <p>Gửi hồ sơ trực tuyến bằng nút ứng tuyển bên dưới.</p>
            <p className="job-deadline">
              <FiClock /> Hạn ứng tuyển: <strong>{job.deadlineLabel}</strong>
            </p>
            <button
              className="job-apply"
              disabled={job.expired}
              onClick={handleApply}
            >
              {job.expired ? "Đã hết hạn ứng tuyển" : "Ứng tuyển ngay"}
            </button>
          </section>
        </main>
        <aside className="detail-job__sidebar" aria-label="Thông tin bổ sung">
          <section className="job-side-card job-company">
            <h2>Thông tin công ty</h2>
            <div className="job-company__identity">
              {job.logo ? (
                <img
                  src={job.logo}
                  alt={`Logo ${job.company}`}
                  onError={(e) => {
                    e.currentTarget.onerror = null;
                    e.currentTarget.src = logo_default;
                  }}
                />
              ) : (
                <span className="job-company__placeholder">
                  <FiBriefcase />
                </span>
              )}
              <h3>{job.company}</h3>
            </div>
            <dl>
              <Fact icon={FiUsers} label="Quy mô" value={job.companySize} />
              <Fact icon={FiCompass} label="Lĩnh vực" value={job.industry} />
              <Fact
                icon={FiMapPin}
                label="Địa chỉ công ty"
                value={job.address}
              />
            </dl>
            {job.companyWebsite && (
              <a
                href={job.companyWebsite}
                target="_blank"
                rel="noopener noreferrer"
              >
                Ghé thăm website công ty ↗
              </a>
            )}
          </section>
          <section className="job-side-card">
            <h2>Thông tin chung</h2>
            <dl>
              <Fact icon={FiAward} label="Cấp bậc" value={job.level} />
              <Fact icon={FiBookOpen} label="Học vấn" value={job.education} />
              <Fact
                icon={FiUsers}
                label="Số lượng tuyển"
                value={job.quantity}
              />
              <Fact
                icon={FiMonitor}
                label="Hình thức làm việc"
                value={job.workFormLabel}
              />
              <Fact
                icon={FiBriefcase}
                label="Loại hình làm việc"
                value={job.jobTypeLabel}
              />
              <Fact icon={FiMapPin} label="Khu vực" value={job.location} />
              <Fact
                icon={FiCalendar}
                label="Hạn ứng tuyển"
                value={job.deadlineLabel}
              />
            </dl>
          </section>
          <section className="job-side-card">
            <h2>
              <FiGrid /> Danh mục nghề nghiệp liên quan
            </h2>
            {job.relatedCategories.length ? (
              <ul className="job-careers">
                {job.relatedCategories.map((category, index) => (
                  <li key={category.categoryId ?? index}>{category.name}</li>
                ))}
              </ul>
            ) : (
              <p className="job-empty">Chưa cập nhật danh mục nghề nghiệp.</p>
            )}
          </section>
          <section className="job-side-card job-safety">
            <span className="job-safety__icon">
              <FiShield />
            </span>
            <h2>Bí kíp làm việc an toàn</h2>
            <p>Chủ động bảo vệ bản thân trong quá trình tìm việc.</p>
            <ul>
              <li>
                <FiCheckCircle />
                <span>
                  Kiểm tra thông tin công ty và người tuyển dụng trước khi gửi
                  hồ sơ.
                </span>
              </li>
              <li>
                <FiCheckCircle />
                <span>
                  Không chuyển tiền đặt cọc hoặc phí để được nhận việc.
                </span>
              </li>
              <li>
                <FiCheckCircle />
                <span>
                  Không chia sẻ mật khẩu, mã OTP hay thông tin tài khoản ngân
                  hàng.
                </span>
              </li>
              <li>
                <FiCheckCircle />
                <span>
                  Làm rõ công việc, lương và lịch làm việc trước khi nhận lời.
                </span>
              </li>
            </ul>
          </section>
        </aside>
      </div>
      <ApplyModal
        open={openApply}
        onClose={() => setOpenApply(false)}
        job={job}
      />
      {selectedImage && (
        <div
          className="job-image-modal"
          role="dialog"
          aria-modal="true"
          aria-label="Ảnh nơi làm việc"
          onClick={() => setSelectedImage(null)}
        >
          <button
            autoFocus
            aria-label="Đóng ảnh"
            onClick={() => setSelectedImage(null)}
          >
            <FiX />
          </button>
          <img
            onClick={(e) => e.stopPropagation()}
            src={selectedImage}
            alt="Nơi làm việc phóng to"
          />
        </div>
      )}
    </div>
  );
}
