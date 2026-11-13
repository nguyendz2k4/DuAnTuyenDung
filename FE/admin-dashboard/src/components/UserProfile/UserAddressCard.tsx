import { useState, useEffect } from "react";
import CompanyOnboardingModal from "./CompanyOnboardingModal";
import { API_BASE_URL } from "../../services/apiConfig";
import {
  buildSafeMapEmbedSrc,
  isGoogleMapsShortLink,
  resolveGoogleMapsUrlAsync,
} from "../../utils/mapUrlHelper";
import type { UserProfile, EmployerProfileData } from "../../types/api";

type Props = {
  user: UserProfile;
};

function parseList(raw?: string | null): string[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) return parsed.map((x) => String(x).trim()).filter(Boolean);
    } catch {
      // fallback
    }
  }
  return trimmed
    .split(/\r?\n|;/)
    .map((x) => x.trim())
    .filter(Boolean);
}

function resolveImg(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://") || url.startsWith("data:")) {
    return url;
  }
  return `${API_BASE_URL}${url.startsWith("/") ? "" : "/"}${url}`;
}

export default function UserAddressCard({ user }: Props) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [resolvedShortSrc, setResolvedShortSrc] = useState("");

  useEffect(() => {
    if (user.mapEmbedUrl && isGoogleMapsShortLink(user.mapEmbedUrl)) {
      resolveGoogleMapsUrlAsync(user.mapEmbedUrl).then((res) => {
        if (res.embedUrl) setResolvedShortSrc(res.embedUrl);
      });
    }
  }, [user.mapEmbedUrl]);

  // Chỉ hiển thị cho Employer
  if ((user.accountType || "").toLowerCase() !== "employer") return null;

  const benefits = parseList(user.companyBenefits);
  const images = parseList(user.companyImages);

  const mapSrc =
    resolvedShortSrc ||
    buildSafeMapEmbedSrc({
      mapEmbedUrl: user.mapEmbedUrl,
      latitude: user.latitude,
      longitude: user.longitude,
      address: user.companyAddress,
    });

  const initialModalData: Partial<EmployerProfileData> = {
    companyName: user.companyName ?? "",
    position: user.position ?? "",
    companyWebsite: user.companyWebsite ?? "",
    description: user.description ?? "",
    vision: user.vision ?? "",
    mission: user.mission ?? "",
    foundedYear: user.foundedYear ?? null,
    companySize: user.companySize ?? "",
    averageAge: user.averageAge ?? "",
    mainIndustry: user.mainIndustry || user.nameIndustry || "",
    businessSectors: user.businessSectors ?? "",
    address: user.companyAddress ?? "",
    latitude: user.latitude ?? null,
    longitude: user.longitude ?? null,
    mapEmbedUrl: user.mapEmbedUrl ?? "",
    companyBenefits: user.companyBenefits ?? "",
    companyImages: user.companyImages ?? "",
    logo: user.logo ?? "",
    isProfileCompleted: user.isProfileCompleted ?? true,
  };

  return (
    <>
      <div className="p-5 border border-gray-200 rounded-2xl dark:border-gray-800 lg:p-6 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between border-b border-gray-100 dark:border-gray-800 pb-4">
          <div className="flex items-center gap-4">
            {user.logo ? (
              <img
                src={resolveImg(user.logo)}
                alt={user.companyName || "Logo"}
                className="w-16 h-16 rounded-xl object-contain border border-gray-200 bg-white p-1"
              />
            ) : (
              <div className="w-16 h-16 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 font-bold text-xl">
                {(user.companyName || "C")[0]}
              </div>
            )}
            <div>
              <h4 className="text-lg font-semibold text-gray-800 dark:text-white/90">
                {user.companyName || "Thông tin công ty"}
              </h4>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {user.mainIndustry || user.nameIndustry || "Chưa cập nhật ngành nghề chính"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setIsModalOpen(true)}
            className="flex items-center justify-center gap-2 rounded-full border border-emerald-600 bg-emerald-600 px-5 py-2.5 text-sm font-medium text-white shadow-theme-xs hover:bg-emerald-700 transition"
          >
            ✏️ Chỉnh sửa hồ sơ công ty
          </button>
        </div>

        {/* Thông tin chung */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Website liên kết</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.companyWebsite ? (
                <a
                  href={user.companyWebsite}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-emerald-600 hover:underline break-all"
                >
                  {user.companyWebsite}
                </a>
              ) : (
                "Chưa cập nhật"
              )}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Năm thành lập</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.foundedYear || "Chưa cập nhật"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Quy mô nhân sự</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.companySize || "Chưa cập nhật"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Độ tuổi trung bình</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.averageAge || "Chưa cập nhật"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Ngành nghề chính</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.mainIndustry || user.nameIndustry || "Chưa cập nhật"}
            </p>
          </div>

          <div>
            <p className="mb-1 text-xs text-gray-500 dark:text-gray-400">Ngành nghề kinh doanh</p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.businessSectors || "Chưa cập nhật"}
            </p>
          </div>
        </div>

        {/* Giới thiệu, Tầm nhìn, Sứ mệnh */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 pt-2 border-t border-gray-100 dark:border-gray-800">
          <div className="lg:col-span-2">
            <p className="mb-1 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
              Giới thiệu về công ty
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {user.description || "Chưa cập nhật bài viết giới thiệu về công ty."}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50">
            <p className="mb-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
              🎯 Tầm nhìn (Vision)
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {user.vision || "Chưa cập nhật"}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-800/50">
            <p className="mb-1 text-xs font-semibold text-teal-700 dark:text-teal-400">
              🚀 Sứ mệnh (Mission)
            </p>
            <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-line">
              {user.mission || "Chưa cập nhật"}
            </p>
          </div>
        </div>

        {/* Phúc lợi */}
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
          <p className="mb-2 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
            🎁 Phúc lợi công ty
          </p>
          {benefits.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {benefits.map((b, i) => (
                <span
                  key={i}
                  className="px-3 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/30 text-emerald-700 dark:text-emerald-300 text-xs font-medium border border-emerald-200 dark:border-emerald-800"
                >
                  ✓ {b}
                </span>
              ))}
            </div>
          ) : (
            <p className="text-sm text-gray-500">Chưa cập nhật phúc lợi.</p>
          )}
        </div>

        {/* Địa điểm & Map */}
        <div className="pt-2 border-t border-gray-100 dark:border-gray-800 space-y-3">
          <div>
            <p className="mb-1 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
              📍 Địa điểm công ty
            </p>
            <p className="text-sm font-medium text-gray-800 dark:text-white">
              {user.companyAddress || "Chưa cập nhật địa chỉ"}
            </p>
          </div>
          {mapSrc && (
            <div className="rounded-xl overflow-hidden border border-gray-200 dark:border-gray-700">
              <iframe
                title="Company Location Map"
                src={mapSrc}
                width="100%"
                height="240"
                style={{ border: 0 }}
                loading="lazy"
              />
            </div>
          )}
        </div>

        {/* Hình ảnh về công ty */}
        {images.length > 0 && (
          <div className="pt-2 border-t border-gray-100 dark:border-gray-800">
            <p className="mb-3 text-xs font-semibold uppercase text-gray-500 dark:text-gray-400">
              🖼️ Hình ảnh về công ty
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {images.map((img, idx) => (
                <div
                  key={idx}
                  className="rounded-xl overflow-hidden border border-gray-200 aspect-video bg-gray-100"
                >
                  <img
                    src={resolveImg(img)}
                    alt={`Company ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <CompanyOnboardingModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        initialData={initialModalData}
        onSaved={() => window.location.reload()}
      />
    </>
  );
}
