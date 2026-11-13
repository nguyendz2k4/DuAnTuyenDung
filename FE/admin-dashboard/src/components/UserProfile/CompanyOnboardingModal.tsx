import { useState, useEffect } from "react";
import api, { API_BASE_URL } from "../../services/apiConfig";
import {
  buildSafeMapEmbedSrc,
  isGoogleMapsShortLink,
  parseGoogleMapsUrl,
  resolveGoogleMapsUrlAsync,
} from "../../utils/mapUrlHelper";
import type { EmployerProfileData } from "../../types/api";

interface CompanyOnboardingModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialData?: Partial<EmployerProfileData> | null;
  onSaved?: (updated: EmployerProfileData) => void;
  isFirstTimeOnboarding?: boolean;
}

const COMPANY_SIZES = [
  "1 - 9 nhân viên",
  "10 - 24 nhân viên",
  "25 - 99 nhân viên",
  "100 - 499 nhân viên",
  "500 - 1000 nhân viên",
  "1000+ nhân viên",
];

const SUGGESTED_BENEFITS = [
  "Bảo hiểm xã hội, BHYT đầy đủ",
  "Thưởng lương tháng 13 & hiệu quả công việc",
  "Khám sức khỏe định kỳ hàng năm",
  "Du lịch, Team building hàng năm",
  "Cấp phát thiết bị làm việc (MacBook/Laptop)",
  "Phụ cấp ăn trưa, gửi xe",
  "Linh hoạt thời gian / Làm việc Hybrid",
  "Đào tạo & tài trợ khóa học nâng cao",
];

function parseJsonOrLines(raw?: string | null): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) {
        return parsed.map((x) => String(x).trim()).filter(Boolean);
      }
    } catch {
      // fallback to splitting
    }
  }
  return trimmed
    .split(/\r?\n|;/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function resolveImageUrl(url?: string): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function CompanyOnboardingModal({
  isOpen,
  onClose,
  initialData,
  onSaved,
  isFirstTimeOnboarding = false,
}: CompanyOnboardingModalProps) {
  const [activeTab, setActiveTab] = useState<"intro" | "general" | "location" | "media">("intro");
  const [saving, setSaving] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);
  const [resolvingMap, setResolvingMap] = useState(false);
  const [resolvedEmbedUrl, setResolvedEmbedUrl] = useState("");
  const [resolvedPlaceName, setResolvedPlaceName] = useState("");
  const [error, setError] = useState("");

  // Form states
  const [companyName, setCompanyName] = useState("");
  const [position, setPosition] = useState("");
  const [companyWebsite, setCompanyWebsite] = useState("");
  const [description, setDescription] = useState("");
  const [vision, setVision] = useState("");
  const [mission, setMission] = useState("");

  const [foundedYear, setFoundedYear] = useState<string>("");
  const [companySize, setCompanySize] = useState("");
  const [averageAge, setAverageAge] = useState("");
  const [mainIndustry, setMainIndustry] = useState("");
  const [businessSectors, setBusinessSectors] = useState("");

  const [address, setAddress] = useState("");
  const [latitude, setLatitude] = useState<string>("");
  const [longitude, setLongitude] = useState<string>("");
  const [mapEmbedUrl, setMapEmbedUrl] = useState("");

  const [benefitsList, setBenefitsList] = useState<string[]>([]);
  const [benefitDraft, setBenefitDraft] = useState("");
  const [logo, setLogo] = useState("");
  const [imagesList, setImagesList] = useState<string[]>([]);
  const [imageUrlDraft, setImageUrlDraft] = useState("");

  useEffect(() => {
    if (!initialData) return;
    setCompanyName(initialData.companyName || "");
    setPosition(initialData.position || "");
    setCompanyWebsite(initialData.companyWebsite || "");
    setDescription(initialData.description || "");
    setVision(initialData.vision || "");
    setMission(initialData.mission || "");
    setFoundedYear(initialData.foundedYear ? String(initialData.foundedYear) : "");
    setCompanySize(initialData.companySize || "");
    setAverageAge(initialData.averageAge || "");
    setMainIndustry(initialData.mainIndustry || "");
    setBusinessSectors(initialData.businessSectors || "");
    setAddress(initialData.address || initialData.companyAddress || "");
    setLatitude(
      initialData.latitude !== null && initialData.latitude !== undefined
        ? String(initialData.latitude)
        : ""
    );
    setLongitude(
      initialData.longitude !== null && initialData.longitude !== undefined
        ? String(initialData.longitude)
        : ""
    );
    setMapEmbedUrl(initialData.mapEmbedUrl || "");
    setResolvedEmbedUrl("");
    setResolvedPlaceName("");
    setBenefitsList(parseJsonOrLines(initialData.companyBenefits));
    setLogo(initialData.logo || "");
    setImagesList(parseJsonOrLines(initialData.companyImages));
  }, [initialData, isOpen]);

  // Tự động chuyển đổi link Google Maps (kể cả link rút gọn maps.app.goo.gl) sang link nhúng hợp lệ
  useEffect(() => {
    const raw = mapEmbedUrl.trim();
    if (!raw) {
      setResolvedEmbedUrl("");
      setResolvedPlaceName("");
      return;
    }

    const syncParsed = parseGoogleMapsUrl(raw);
    if (syncParsed.embedUrl && !syncParsed.isShortLink) {
      setResolvedEmbedUrl(syncParsed.embedUrl);
      if (syncParsed.placeName) setResolvedPlaceName(syncParsed.placeName);
      if (syncParsed.latitude !== undefined && !latitude) {
        setLatitude(String(syncParsed.latitude));
      }
      if (syncParsed.longitude !== undefined && !longitude) {
        setLongitude(String(syncParsed.longitude));
      }
      return;
    }

    if (isGoogleMapsShortLink(raw) || raw.startsWith("http")) {
      let cancelled = false;
      setResolvingMap(true);
      const timer = setTimeout(async () => {
        const result = await resolveGoogleMapsUrlAsync(raw);
        if (cancelled) return;
        setResolvingMap(false);
        if (result.embedUrl) {
          setResolvedEmbedUrl(result.embedUrl);
          if (result.placeName) {
            setResolvedPlaceName(result.placeName);
            setAddress((prev) => prev.trim() || result.placeName || "");
          }
          if (result.latitude !== undefined) {
            setLatitude(String(result.latitude));
          }
          if (result.longitude !== undefined) {
            setLongitude(String(result.longitude));
          }
        }
      }, 250);

      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }
  }, [mapEmbedUrl]);

  if (!isOpen) return null;

  const handleUploadFile = async (file: File, target: "logo" | "gallery") => {
    setError("");
    const formData = new FormData();
    formData.append("file", file);

    try {
      if (target === "logo") setUploadingLogo(true);
      else setUploadingGallery(true);

      const { data } = await api.post<{ url: string }>("/api/employer/upload-image", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      if (data?.url) {
        if (target === "logo") {
          setLogo(data.url);
        } else {
          setImagesList((prev) => [...prev, data.url]);
        }
      }
    } catch (err) {
      console.error("Upload ảnh thất bại:", err);
      setError("Tải ảnh lên thất bại. Vui lòng kiểm tra định dạng ảnh (.jpg, .png, .webp).");
    } finally {
      setUploadingLogo(false);
      setUploadingGallery(false);
    }
  };

  const handleAddBenefit = (text?: string) => {
    const val = (text ?? benefitDraft).trim();
    if (!val) return;
    if (!benefitsList.includes(val)) {
      setBenefitsList((prev) => [...prev, val]);
    }
    if (!text) setBenefitDraft("");
  };

  const handleRemoveBenefit = (idx: number) => {
    setBenefitsList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleAddImageUrl = () => {
    const val = imageUrlDraft.trim();
    if (!val) return;
    if (!imagesList.includes(val)) {
      setImagesList((prev) => [...prev, val]);
    }
    setImageUrlDraft("");
  };

  const handleRemoveImage = (idx: number) => {
    setImagesList((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) {
      setError("Trình duyệt không hỗ trợ định vị GPS.");
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLatitude(pos.coords.latitude.toFixed(6));
        setLongitude(pos.coords.longitude.toFixed(6));
      },
      () => {
        setError("Không thể lấy vị trí hiện tại. Bạn có thể nhập tọa độ hoặc địa chỉ trực tiếp.");
      }
    );
  };

  // Tạo link nhúng bản đồ an toàn (không bao giờ truyền trực tiếp link rút gọn maps.app.goo.gl vào iframe)
  const computedMapSrc =
    resolvedEmbedUrl ||
    buildSafeMapEmbedSrc({
      mapEmbedUrl,
      latitude,
      longitude,
      address,
    });

  const handleSave = async (markCompleted = true) => {
    setError("");
    setSaving(true);
    try {
      const finalMapUrlToSave = resolvedEmbedUrl || computedMapSrc || mapEmbedUrl.trim();
      const payload = {
        companyName: companyName.trim() || initialData?.companyName || "Công ty",
        position: position.trim() || "Nhà tuyển dụng",
        companyWebsite: companyWebsite.trim(),
        description: description.trim(),
        vision: vision.trim(),
        mission: mission.trim(),
        foundedYear: foundedYear ? parseInt(foundedYear, 10) || null : null,
        companySize: companySize.trim(),
        averageAge: averageAge.trim(),
        mainIndustry: mainIndustry.trim(),
        businessSectors: businessSectors.trim(),
        address: address.trim(),
        companyAddress: address.trim(),
        latitude: latitude ? parseFloat(latitude) : null,
        longitude: longitude ? parseFloat(longitude) : null,
        mapEmbedUrl: finalMapUrlToSave,
        companyBenefits: JSON.stringify(benefitsList),
        logo: logo.trim(),
        companyImages: JSON.stringify(imagesList),
        isProfileCompleted: markCompleted,
      };

      await api.put("/api/employer/profile", payload);

      const { data: updatedProfile } = await api.get<EmployerProfileData>("/api/employer/profile");
      if (onSaved && updatedProfile) {
        onSaved(updatedProfile);
      }
      onClose();
    } catch (err: unknown) {
      console.error("Lỗi lưu thông tin công ty:", err);
      const axErr = err as {
        response?: { data?: { message?: string; Message?: string } };
      };
      const serverMsg =
        axErr?.response?.data?.message || axErr?.response?.data?.Message;
      setError(
        serverMsg ||
          "Không thể lưu thông tin công ty. Vui lòng kiểm tra kết nối Backend và thử lại."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-800 w-full max-w-4xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white flex items-start justify-between">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-medium mb-2">
              <span>🏢 Hồ sơ Doanh nghiệp</span>
              {isFirstTimeOnboarding && (
                <span className="bg-amber-400 text-gray-900 font-bold px-2 py-0.5 rounded-full">
                  Chào mừng Nhà tuyển dụng mới!
                </span>
              )}
            </div>
            <h2 className="text-xl font-bold">
              {isFirstTimeOnboarding
                ? "Giới thiệu về Công ty của bạn"
                : "Cập nhật thông tin chi tiết Công ty"}
            </h2>
            <p className="text-sm text-emerald-50 mt-1">
              Các thông tin dưới đây không bắt buộc, nhưng một hồ sơ công ty đầy đủ sẽ giúp thu hút ứng viên chất lượng hơn.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition"
            title="Đóng"
          >
            ✕
          </button>
        </div>

        {/* Navigation Tabs (Grid 2-4 cột không bị thanh cuộn ngang che chữ) */}
        <div className="grid grid-cols-2 md:grid-cols-4 border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/50 px-4">
          {[
            { id: "intro", label: "1. Giới thiệu & Tầm nhìn" },
            { id: "general", label: "2. Thông tin chung" },
            { id: "location", label: "3. Địa điểm & Ghim Map" },
            { id: "media", label: "4. Phúc lợi & Hình ảnh" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id as typeof activeTab)}
              className={`py-3 px-2 text-xs sm:text-sm font-medium border-b-2 text-center transition ${
                activeTab === tab.id
                  ? "border-emerald-600 text-emerald-600 dark:text-emerald-400 dark:border-emerald-400 bg-white dark:bg-gray-900"
                  : "border-transparent text-gray-600 dark:text-gray-400 hover:text-gray-900"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {error && (
            <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* TAB 1: INTRO */}
          {activeTab === "intro" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Tên công ty / Tổ chức
                  </label>
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="VD: Công ty Cổ phần Công nghệ ABC"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Website liên kết công ty
                  </label>
                  <input
                    type="url"
                    value={companyWebsite}
                    onChange={(e) => setCompanyWebsite(e.target.value)}
                    placeholder="https://tencongty.vn"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Giới thiệu về công ty
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Viết đôi nét giới thiệu về lịch sử hình thành, văn hóa doanh nghiệp, sản phẩm/dịch vụ nổi bật..."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    🎯 Tầm nhìn (Vision)
                  </label>
                  <textarea
                    rows={3}
                    value={vision}
                    onChange={(e) => setVision(e.target.value)}
                    placeholder="Mục tiêu dài hạn và định hướng phát triển của công ty..."
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    🚀 Sứ mệnh (Mission)
                  </label>
                  <textarea
                    rows={3}
                    value={mission}
                    onChange={(e) => setMission(e.target.value)}
                    placeholder="Giá trị cốt lõi mà công ty mang lại cho khách hàng, nhân viên và xã hội..."
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: GENERAL INFO */}
          {activeTab === "general" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Năm thành lập
                  </label>
                  <input
                    type="number"
                    min={1900}
                    max={new Date().getFullYear()}
                    value={foundedYear}
                    onChange={(e) => setFoundedYear(e.target.value)}
                    placeholder="VD: 2018"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Quy mô công ty
                  </label>
                  <select
                    value={companySize}
                    onChange={(e) => setCompanySize(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  >
                    <option value="">-- Chọn quy mô --</option>
                    {COMPANY_SIZES.map((sz) => (
                      <option key={sz} value={sz}>
                        {sz}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Độ tuổi trung bình
                  </label>
                  <input
                    type="text"
                    value={averageAge}
                    onChange={(e) => setAverageAge(e.target.value)}
                    placeholder="VD: 24 - 28 tuổi"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Ngành nghề chính
                  </label>
                  <input
                    type="text"
                    value={mainIndustry}
                    onChange={(e) => setMainIndustry(e.target.value)}
                    placeholder="VD: Công nghệ thông tin / Phần mềm"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Chức vụ người đại diện
                  </label>
                  <input
                    type="text"
                    value={position}
                    onChange={(e) => setPosition(e.target.value)}
                    placeholder="VD: HR Manager / Giám đốc nhân sự"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Các ngành nghề kinh doanh liên quan
                </label>
                <textarea
                  rows={3}
                  value={businessSectors}
                  onChange={(e) => setBusinessSectors(e.target.value)}
                  placeholder="VD: Phát triển phần mềm, Trí tuệ nhân tạo (AI), Tư vấn chuyển đổi số, Thương mại điện tử..."
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* TAB 3: LOCATION & MAP PIN */}
          {activeTab === "location" && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Địa chỉ trụ sở / Văn phòng làm việc
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="VD: Tầng 12, Tòa nhà Keangnam, Phạm Hùng, Nam Từ Liêm, Hà Nội"
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Vĩ độ (Latitude)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    placeholder="VD: 21.0168"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    Kinh độ (Longitude)
                  </label>
                  <input
                    type="number"
                    step="any"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    placeholder="VD: 105.7838"
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    className="w-full rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-4 py-2.5 text-sm font-medium transition"
                  >
                    📍 Ghim tọa độ GPS hiện tại
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Link Google Maps (Hỗ trợ link chia sẻ rút gọn <code>maps.app.goo.gl/...</code>, link đầy đủ hoặc mã nhúng <code>&lt;iframe&gt;</code>)
                </label>
                <input
                  type="text"
                  value={mapEmbedUrl}
                  onChange={(e) => setMapEmbedUrl(e.target.value)}
                  placeholder="Dán link chia sẻ Google Maps (VD: https://maps.app.goo.gl/...) hoặc nhập địa chỉ ở trên"
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2.5 text-sm focus:border-emerald-500 focus:outline-none"
                />
                {resolvingMap && (
                  <p className="mt-1.5 text-xs text-emerald-600 font-medium">
                    ⏳ Đang tự động giải mã link Google Maps rút gọn để ghim tọa độ...
                  </p>
                )}
                {!resolvingMap && resolvedPlaceName && (
                  <p className="mt-1.5 text-xs text-emerald-700 dark:text-emerald-400">
                    ✓ Đã nhận diện địa điểm: <strong>{resolvedPlaceName}</strong>
                    {latitude && longitude ? ` (${latitude}, ${longitude})` : ""}
                  </p>
                )}
              </div>

              {computedMapSrc ? (
                <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
                  <div className="bg-gray-100 dark:bg-gray-800 px-4 py-2 text-xs font-medium text-gray-600 dark:text-gray-300 flex flex-wrap items-center justify-between gap-2">
                    <span>🗺️ Xem trước vị trí ghim trên bản đồ</span>
                    {latitude && longitude && (
                      <span>
                        Tọa độ: {latitude}, {longitude}
                      </span>
                    )}
                  </div>
                  <iframe
                    title="Company Map Preview"
                    src={computedMapSrc}
                    width="100%"
                    height="270"
                    style={{ border: 0 }}
                    loading="lazy"
                    referrerPolicy="no-referrer-when-downgrade"
                  />
                </div>
              ) : (
                <div className="p-6 rounded-xl border border-dashed border-gray-300 text-center text-sm text-gray-500">
                  {resolvingMap
                    ? "Đang tải bản đồ từ đường dẫn của bạn..."
                    : "Nhập địa chỉ, tọa độ hoặc dán link Google Maps để xem trước vị trí ghim trên bản đồ."}
                </div>
              )}
            </div>
          )}

          {/* TAB 4: BENEFITS & IMAGES */}
          {activeTab === "media" && (
            <div className="space-y-6">
              {/* Benefits */}
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🎁 Chế độ phúc lợi của công ty
                </label>
                <div className="flex gap-2 mb-3">
                  <input
                    type="text"
                    value={benefitDraft}
                    onChange={(e) => setBenefitDraft(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddBenefit();
                      }
                    }}
                    placeholder="Nhập phúc lợi và nhấn Thêm (VD: Thưởng lễ tết, Bảo hiểm sức khỏe...)"
                    className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleAddBenefit()}
                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium"
                  >
                    + Thêm
                  </button>
                </div>

                {/* Quick suggestions */}
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {SUGGESTED_BENEFITS.map((sug) => (
                    <button
                      key={sug}
                      type="button"
                      onClick={() => handleAddBenefit(sug)}
                      className="text-xs px-2.5 py-1 rounded-full bg-gray-100 hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 border border-gray-200 transition"
                    >
                      + {sug}
                    </button>
                  ))}
                </div>

                {benefitsList.length > 0 && (
                  <ul className="space-y-1.5">
                    {benefitsList.map((item, idx) => (
                      <li
                        key={idx}
                        className="flex items-center justify-between bg-emerald-50/60 dark:bg-gray-800 border border-emerald-100 dark:border-gray-700 px-3.5 py-2 rounded-xl text-sm"
                      >
                        <span className="text-gray-800 dark:text-gray-200">✓ {item}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveBenefit(idx)}
                          className="text-red-500 hover:text-red-700 text-xs font-medium"
                        >
                          Xóa
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Logo */}
              <div className="border-t border-gray-200 dark:border-gray-800 pt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🏷️ Logo công ty
                </label>
                <div className="flex flex-wrap items-center gap-4">
                  {logo ? (
                    <img
                      src={resolveImageUrl(logo)}
                      alt="Company Logo"
                      className="w-20 h-20 rounded-xl object-contain border border-gray-200 bg-white p-1"
                    />
                  ) : (
                    <div className="w-20 h-20 rounded-xl border border-dashed border-gray-300 flex items-center justify-center text-xs text-gray-400">
                      Chưa có
                    </div>
                  )}
                  <div className="flex-1 space-y-2 min-w-[240px]">
                    <div className="flex gap-2">
                      <label className="cursor-pointer inline-flex items-center px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-medium transition">
                        {uploadingLogo ? "Đang tải lên..." : "📤 Tải ảnh Logo từ máy"}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          disabled={uploadingLogo}
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (f) handleUploadFile(f, "logo");
                          }}
                        />
                      </label>
                      {logo && (
                        <button
                          type="button"
                          onClick={() => setLogo("")}
                          className="text-xs text-red-500 hover:underline"
                        >
                          Xóa logo
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      value={logo}
                      onChange={(e) => setLogo(e.target.value)}
                      placeholder="Hoặc dán trực tiếp URL logo..."
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3 py-1.5 text-xs"
                    />
                  </div>
                </div>
              </div>

              {/* Company Gallery Images */}
              <div className="border-t border-gray-200 dark:border-gray-800 pt-4">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                  🖼️ Hình ảnh văn phòng & hoạt động công ty
                </label>
                <div className="flex flex-wrap gap-2 mb-3">
                  <label className="cursor-pointer inline-flex items-center px-4 py-2 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 text-sm font-medium transition">
                    {uploadingGallery ? "Đang tải ảnh..." : "📷 Tải ảnh công ty lên"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingGallery}
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadFile(f, "gallery");
                      }}
                    />
                  </label>
                  <div className="flex flex-1 gap-2 min-w-[240px]">
                    <input
                      type="text"
                      value={imageUrlDraft}
                      onChange={(e) => setImageUrlDraft(e.target.value)}
                      placeholder="Hoặc dán link hình ảnh công ty..."
                      className="flex-1 rounded-xl border border-gray-300 dark:border-gray-700 dark:bg-gray-800 px-3.5 py-2 text-sm"
                    />
                    <button
                      type="button"
                      onClick={handleAddImageUrl}
                      className="px-3.5 py-2 rounded-xl bg-gray-800 text-white text-sm"
                    >
                      Thêm link
                    </button>
                  </div>
                </div>

                {imagesList.length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {imagesList.map((img, idx) => (
                      <div
                        key={idx}
                        className="relative group rounded-xl overflow-hidden border border-gray-200 aspect-video bg-gray-100"
                      >
                        <img
                          src={resolveImageUrl(img)}
                          alt={`Company ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveImage(idx)}
                          className="absolute top-1.5 right-1.5 bg-red-600 text-white text-xs px-2 py-1 rounded-lg opacity-90 hover:opacity-100"
                        >
                          Xóa
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-gray-500">Chưa có hình ảnh giới thiệu văn phòng công ty.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 dark:bg-gray-800/80 border-t border-gray-200 dark:border-gray-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {isFirstTimeOnboarding && (
              <button
                type="button"
                onClick={() => handleSave(true)}
                disabled={saving}
                className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 underline"
              >
                Bỏ qua & cập nhật sau trong mục Hồ sơ công ty
              </button>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="px-4 py-2.5 rounded-xl border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 text-sm font-medium hover:bg-gray-100 transition"
            >
              Để sau
            </button>
            <button
              type="button"
              onClick={() => handleSave(true)}
              disabled={saving}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition disabled:opacity-50"
            >
              {saving ? "Đang lưu..." : "💾 Lưu thông tin công ty"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
