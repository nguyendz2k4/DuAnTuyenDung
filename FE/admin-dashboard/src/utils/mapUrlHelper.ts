import api from "../services/apiConfig";

export interface ParsedMapResult {
  embedUrl: string;
  latitude?: number;
  longitude?: number;
  placeName?: string;
  isShortLink?: boolean;
  originalUrl?: string;
}

/**
 * Kiểm tra xem URL có phải là link rút gọn của Google Maps không
 */
export function isGoogleMapsShortLink(rawInput: string): boolean {
  const trimmed = rawInput.trim();
  return /^https?:\/\/(?:maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/maps)\//i.test(trimmed);
}

/**
 * Phân tích URL Google Maps đầy đủ hoặc mã <iframe> thành embedUrl + tọa độ + tên địa điểm
 */
export function parseGoogleMapsUrl(rawInput?: string | null): ParsedMapResult {
  if (!rawInput) return { embedUrl: "" };
  let raw = rawInput.trim();
  if (!raw) return { embedUrl: "" };

  // 1. Nếu người dùng dán cả thẻ <iframe src="...">
  const iframeMatch = raw.match(/src\s*=\s*["']([^"']+)["']/i);
  if (iframeMatch?.[1]) {
    raw = iframeMatch[1].trim();
  }

  // 2. Nếu đã là link embed chuẩn của Google Maps
  if (/\/maps\/embed/i.test(raw) || /[?&]output=embed/i.test(raw)) {
    return { embedUrl: raw, originalUrl: raw };
  }

  // 3. Nếu là link rút gọn (maps.app.goo.gl / goo.gl/maps) -> không nhúng trực tiếp vào iframe vì sẽ bị X-Frame-Options chặn
  if (isGoogleMapsShortLink(raw)) {
    return {
      embedUrl: "",
      isShortLink: true,
      originalUrl: raw,
    };
  }

  // 4. Nếu là link Google Maps đầy đủ (VD: https://www.google.com/maps/place/Viettel+.../@18.792,105.647,17z/data=...!3d18.7925726!4d105.6500996)
  let latitude: number | undefined;
  let longitude: number | undefined;
  let placeName: string | undefined;

  // Ưu tiên lấy tọa độ ghim chính xác từ !3d<lat>!4d<lng>
  const pinMatch = raw.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
  if (pinMatch) {
    const pLat = parseFloat(pinMatch[1]);
    const pLng = parseFloat(pinMatch[2]);
    if (!Number.isNaN(pLat) && !Number.isNaN(pLng)) {
      latitude = pLat;
      longitude = pLng;
    }
  } else {
    // Hoặc lấy từ @<lat>,<lng>
    const atMatch = raw.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    if (atMatch) {
      const aLat = parseFloat(atMatch[1]);
      const aLng = parseFloat(atMatch[2]);
      if (!Number.isNaN(aLat) && !Number.isNaN(aLng)) {
        latitude = aLat;
        longitude = aLng;
      }
    }
  }

  // Lấy tên địa điểm từ /maps/place/<name> hoặc /maps/search/<name>
  const placeMatch = raw.match(/\/maps\/(?:place|search)\/([^/@?#]+)/i);
  if (placeMatch?.[1]) {
    try {
      placeName = decodeURIComponent(placeMatch[1].replace(/\+/g, " ")).trim();
    } catch {
      placeName = placeMatch[1].replace(/\+/g, " ").trim();
    }
  } else {
    const qMatch = raw.match(/[?&](?:q|query)=([^&#]+)/i);
    if (qMatch?.[1]) {
      try {
        placeName = decodeURIComponent(qMatch[1].replace(/\+/g, " ")).trim();
      } catch {
        placeName = qMatch[1].replace(/\+/g, " ").trim();
      }
    }
  }

  if (latitude !== undefined && longitude !== undefined) {
    const query = placeName
      ? `${placeName} (${latitude},${longitude})`
      : `${latitude},${longitude}`;
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(query)}&hl=vi&z=16&output=embed`,
      latitude,
      longitude,
      placeName,
      originalUrl: raw,
    };
  }

  if (placeName) {
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(placeName)}&hl=vi&z=16&output=embed`,
      placeName,
      originalUrl: raw,
    };
  }

  // Nếu người dùng nhập tên địa điểm hoặc câu truy vấn trực tiếp (không phải http)
  if (!/^https?:\/\//i.test(raw)) {
    return {
      embedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(raw)}&hl=vi&z=16&output=embed`,
      placeName: raw,
    };
  }

  return { embedUrl: "", originalUrl: raw };
}

/**
 * Giải mã link rút gọn Google Maps (maps.app.goo.gl) sang embedUrl + tọa độ
 */
export async function resolveGoogleMapsUrlAsync(rawUrl: string): Promise<ParsedMapResult> {
  const localParsed = parseGoogleMapsUrl(rawUrl);
  if (localParsed.embedUrl && !localParsed.isShortLink) {
    return localParsed;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) return { embedUrl: "" };

  // Thử qua Vite dev middleware trước (hoạt động tức thì không cần restart Backend)
  try {
    const res = await fetch(`/__resolve-map-url?url=${encodeURIComponent(trimmed)}`);
    if (res.ok) {
      const data = await res.json();
      if (data?.success && data?.resolvedUrl) {
        const parsed = parseGoogleMapsUrl(data.resolvedUrl);
        if (parsed.embedUrl) {
          return parsed;
        }
      }
    }
  } catch {
    // Bỏ qua và thử tiếp qua Backend API
  }

  // Thử tiếp qua .NET Backend API (/api/employer/resolve-map-url)
  try {
    const { data } = await api.get<{
      success: boolean;
      embedUrl?: string;
      latitude?: number;
      longitude?: number;
      placeName?: string;
      resolvedUrl?: string;
    }>(`/api/employer/resolve-map-url`, {
      params: { url: trimmed },
    });

    if (data?.success && data.embedUrl) {
      return {
        embedUrl: data.embedUrl,
        latitude: data.latitude,
        longitude: data.longitude,
        placeName: data.placeName,
        originalUrl: data.resolvedUrl || trimmed,
      };
    }
    if (data?.resolvedUrl) {
      const parsed = parseGoogleMapsUrl(data.resolvedUrl);
      if (parsed.embedUrl) return parsed;
    }
  } catch {
    // ignore
  }

  return localParsed;
}

/**
 * Tạo link nhúng bản đồ an toàn cho <iframe> từ dữ liệu hồ sơ công ty
 */
export function buildSafeMapEmbedSrc(options: {
  mapEmbedUrl?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  address?: string | null;
}): string {
  const { mapEmbedUrl, latitude, longitude, address } = options;

  if (mapEmbedUrl && mapEmbedUrl.trim()) {
    const parsed = parseGoogleMapsUrl(mapEmbedUrl);
    if (parsed.embedUrl) {
      return parsed.embedUrl;
    }
  }

  const latNum = latitude !== null && latitude !== undefined && latitude !== "" ? Number(latitude) : NaN;
  const lngNum = longitude !== null && longitude !== undefined && longitude !== "" ? Number(longitude) : NaN;
  if (!Number.isNaN(latNum) && !Number.isNaN(lngNum)) {
    return `https://maps.google.com/maps?q=${latNum},${lngNum}&hl=vi&z=16&output=embed`;
  }

  if (address && address.trim()) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(address.trim())}&hl=vi&z=16&output=embed`;
  }

  return "";
}
