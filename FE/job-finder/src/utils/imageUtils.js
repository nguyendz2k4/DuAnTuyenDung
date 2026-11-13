import { API_HOST } from "../services/api";

// Logo mặc định khi không có ảnh
import logo_default from "../assets/imgs/logo_cty/conca.jpg";
import logo_6839 from "../assets/imgs/logo_cty/6839214e8b93a1748574542.jpg";
import logo_685a from "../assets/imgs/logo_cty/685a02c8b8e171750729416.jpg";
import logo_chum from "../assets/imgs/logo_cty/chum.jpg";
import logo_softdreams_jpg from "../assets/imgs/logo_cty/cong-ty-co-phan-dau-tu-cong-nghe-va-thuong-mai-softdreams-5c6cb0f7177cb_rs.jpg";
import logo_softdreams_webp from "../assets/imgs/logo_cty/cong-ty-co-phan-dau-tu-cong-nghe-va-thuong-mai-softdreams-5c6cb0f7177cb_rs.webp";
import logo_shiny from "../assets/imgs/logo_cty/cong-ty-tnhh-dich-vu-shiny-viet-nam-3f49cbe8540ea765411ab39bf9a3487a-6666d74f591b7.jpg";
import logo_galaxy from "../assets/imgs/logo_cty/galaxy-debt-trading-company-limited-f8f5c5a006471f597baff8f7d7250f3b-664f196d38443.jpg";
import logo_nhasach from "../assets/imgs/logo_cty/ho-kinh-doanh-nha-sach-26-nghia-do-cf4ad8159bb95f65d91b1ad84837c5d0-661c8519c2239.jpg";
import logo_molex from "../assets/imgs/logo_cty/molex.jpg";
import logo_rpc from "../assets/imgs/logo_cty/rPCNoFEBqjn0xSRmBnP1qSz4d0pgu7Qd_1646886967____d05cd2fcf1c70310dae9bd323e481747.jpg";
import logo_s54 from "../assets/imgs/logo_cty/s54gg5Bs02p6fU6grpBqgTVzH06h48qE_1714701647____117c7375c721dc59c52c32e2a14188cd.jpg";
import logo_zxg from "../assets/imgs/logo_cty/Zxg3bWR0xVc16cksBK7M45oEiMYXUSpg_1697276091____7243abd303658fc56e1eaf6ccc9c90a4.jpg";

const BUNDLED_LOGOS = {
  "conca.jpg": logo_default,
  "6839214e8b93a1748574542.jpg": logo_6839,
  "685a02c8b8e171750729416.jpg": logo_685a,
  "chum.jpg": logo_chum,
  "cong-ty-co-phan-dau-tu-cong-nghe-va-thuong-mai-softdreams-5c6cb0f7177cb_rs.jpg": logo_softdreams_jpg,
  "cong-ty-co-phan-dau-tu-cong-nghe-va-thuong-mai-softdreams-5c6cb0f7177cb_rs.webp": logo_softdreams_webp,
  "cong-ty-tnhh-dich-vu-shiny-viet-nam-3f49cbe8540ea765411ab39bf9a3487a-6666d74f591b7.jpg": logo_shiny,
  "galaxy-debt-trading-company-limited-f8f5c5a006471f597baff8f7d7250f3b-664f196d38443.jpg": logo_galaxy,
  "ho-kinh-doanh-nha-sach-26-nghia-do-cf4ad8159bb95f65d91b1ad84837c5d0-661c8519c2239.jpg": logo_nhasach,
  "molex.jpg": logo_molex,
  "rpcnofebqjn0xsrmbnp1qsz4d0pgu7qd_1646886967____d05cd2fcf1c70310dae9bd323e481747.jpg": logo_rpc,
  "s54gg5bs02p6fu6grpbqgtvzh06h48qe_1714701647____117c7375c721dc59c52c32e2a14188cd.jpg": logo_s54,
  "zxg3bwr0xvc16cksbk7m45oeimyxuspg_1697276091____7243abd303658fc56e1eaf6ccc9c90a4.jpg": logo_zxg,
};

/**
 * Xử lý URL ảnh từ .NET backend hoặc assets có sẵn
 * Hàm này gom logic đang bị copy-paste ở 3+ file (homePage, detailJob, favoriteJobs)
 * 
 * @param {string} imagePath - Tên file, đường dẫn tương đối (/uploads/companies/...) hoặc URL đầy đủ
 * @param {string} folder - Thư mục chứa ảnh trên server (mặc định: "images/companies")
 * @returns {string} URL đầy đủ của ảnh
 */
export const getImageUrl = (imagePath, folder = "images/companies") => {
  if (!imagePath) return logo_default;

  // Nếu chuỗi có nhiều ảnh phân tách bởi dấu phẩy thì lấy ảnh đầu tiên
  const raw = Array.isArray(imagePath)
    ? String(imagePath[0] || "").trim()
    : String(imagePath).split(",")[0].trim();

  if (!raw) return logo_default;
  if (
    raw.startsWith("http://") ||
    raw.startsWith("https://") ||
    raw.startsWith("data:") ||
    raw.startsWith("blob:") ||
    raw.startsWith("/static/")
  ) {
    return raw;
  }

  const normalized = raw.replace(/\\/g, "/").replace(/^\/+/, "");
  const fileNameLower = normalized.split("/").pop()?.toLowerCase();

  // Nếu trùng tên file logo mẫu có sẵn trong bundle thì trả về trực tiếp để luôn hiển thị tức thì
  if (fileNameLower && BUNDLED_LOGOS[fileNameLower] && !normalized.startsWith("uploads/jobs/")) {
    return BUNDLED_LOGOS[fileNameLower];
  }

  // Nếu path từ Backend đã có sẵn prefix thư mục tĩnh (uploads/... hoặc images/...) thì không nối lặp folder
  if (normalized.startsWith("uploads/") || normalized.startsWith("images/")) {
    return `${API_HOST}/${normalized}`;
  }

  const cleanFolder = String(folder || "images/companies").replace(/^\/+|\/+$/g, "");
  return `${API_HOST}/${cleanFolder}/${normalized}`;
};

/**
 * Resolve URL từ path tương đối sang URL tuyệt đối
 * Dùng cho ảnh gallery, logo job detail...
 * 
 * @param {string} path - Đường dẫn cần resolve
 * @returns {string} URL đầy đủ
 */
export const resolveImageUrl = (path) => {
  if (!path) return logo_default;
  const cleanPath = String(path).trim();
  if (!cleanPath) return logo_default;
  if (
    cleanPath.startsWith("http://") ||
    cleanPath.startsWith("https://") ||
    cleanPath.startsWith("data:") ||
    cleanPath.startsWith("blob:") ||
    cleanPath.startsWith("/static/")
  ) {
    return cleanPath;
  }

  const normalized = cleanPath.replace(/\\/g, "/").replace(/^\/+/, "");
  const fileNameLower = normalized.split("/").pop()?.toLowerCase();
  if (fileNameLower && BUNDLED_LOGOS[fileNameLower] && !normalized.startsWith("uploads/jobs/")) {
    return BUNDLED_LOGOS[fileNameLower];
  }

  if (normalized.startsWith("uploads/") || normalized.startsWith("images/")) {
    return `${API_HOST}/${normalized}`;
  }

  // Nếu chỉ là tên file đơn lẻ (ví dụ: "molex.jpg"), tìm trong thư mục images/companies
  if (!normalized.includes("/")) {
    return `${API_HOST}/images/companies/${normalized}`;
  }

  return `${API_HOST}/${normalized}`;
};

export { logo_default };
