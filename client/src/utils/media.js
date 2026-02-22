const apiBase = import.meta.env.VITE_API_BASE_URL || "http://127.0.0.1:5001/api";
const apiOrigin = apiBase.replace(/\/api\/?$/, "");

export const resolveMediaSrc = (value) => {
  if (!value) return "";
  const raw = String(value).trim();
  if (!raw) return "";

  if (raw.startsWith("data:")) {
    return raw.replace(/\s/g, "");
  }

  if (raw.startsWith("blob:") || raw.startsWith("http://") || raw.startsWith("https://")) {
    return raw;
  }

  if (raw.startsWith("//")) {
    return `${window.location.protocol}${raw}`;
  }

  if (raw.startsWith("/")) {
    return `${apiOrigin}${raw}`;
  }

  return `${apiOrigin}/${raw}`;
};
