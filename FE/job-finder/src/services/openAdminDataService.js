const OPEN_ADMIN_DATA_BASE_URL = "https://api.openadmindata.org/api/v1/vn";

let cachedProvinces = null;
const cachedWardsBySlug = new Map();

/**
 * Lấy danh sách toàn bộ Tỉnh/Thành phố Việt Nam từ Open Admin Data API
 * Endpoint: https://api.openadmindata.org/api/v1/vn/province.json
 * @returns {Promise<Array<{id: string, name_local: string, name_en: string, slug: string}>>}
 */
export async function fetchVietnamProvinces() {
  if (cachedProvinces && cachedProvinces.length > 0) {
    return cachedProvinces;
  }

  const response = await fetch(`${OPEN_ADMIN_DATA_BASE_URL}/province.json`);
  if (!response.ok) {
    throw new Error(`Không thể tải danh sách Tỉnh/Thành phố (${response.status})`);
  }

  const data = await response.json();
  const entities = Array.isArray(data?.entities) ? data.entities : [];
  cachedProvinces = entities;
  return entities;
}

/**
 * Lấy danh sách toàn bộ Phường/Xã theo slug của Tỉnh/Thành phố từ Open Admin Data API
 * Endpoint: https://api.openadmindata.org/api/v1/vn/province/{slug}.json
 * @param {string} provinceSlug - Ví dụ: "ha-noi-01"
 * @returns {Promise<Array<{id: string, name_local: string, name_en: string, slug: string, parent_id: string}>>}
 */
export async function fetchVietnamWardsByProvinceSlug(provinceSlug) {
  if (!provinceSlug) return [];

  if (cachedWardsBySlug.has(provinceSlug)) {
    return cachedWardsBySlug.get(provinceSlug);
  }

  const response = await fetch(
    `${OPEN_ADMIN_DATA_BASE_URL}/province/${encodeURIComponent(provinceSlug)}.json`
  );
  if (!response.ok) {
    throw new Error(`Không thể tải danh sách Phường/Xã (${response.status})`);
  }

  const data = await response.json();
  const entities = Array.isArray(data?.children?.entities) ? data.children.entities : [];
  cachedWardsBySlug.set(provinceSlug, entities);
  return entities;
}

/**
 * Xóa bộ nhớ đệm (dùng trong unit test)
 */
export function clearOpenAdminDataCache() {
  cachedProvinces = null;
  cachedWardsBySlug.clear();
}

const openAdminDataService = {
  fetchVietnamProvinces,
  fetchVietnamWardsByProvinceSlug,
  clearOpenAdminDataCache,
};

export default openAdminDataService;
