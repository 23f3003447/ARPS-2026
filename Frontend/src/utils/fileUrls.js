const API_URL = (import.meta.env.VITE_BACKEND_URL || "").replace(/\/+$/, "");

// ==========================================
// NORMALIZE PRIVATE FILE PATH
// ==========================================

export const normalizeFilePath = (filePath) => {
  if (typeof filePath !== "string" || !filePath.trim()) {
    return null;
  }

  let normalized = filePath.trim().replace(/\\/g, "/").replace(/^\/+/, "");

  // Support legacy database paths during migration.

  if (normalized.startsWith("uploads/")) {
    normalized = normalized.replace(/^uploads\//, "private_uploads/");
  }

  const parts = normalized.split("/");

  if (
    parts.length !== 4 ||
    parts[0] !== "private_uploads" ||
    !["participant", "volunteer", "accompanying"].includes(parts[1]) ||
    !["photos", "passports", "visas"].includes(parts[2]) ||
    parts.some((part) => !part || part === "." || part === "..")
  ) {
    return null;
  }

  return normalized;
};

// ==========================================
// PRIVATE FILE PREVIEW URL
// ==========================================

export const getFileUrl = (filePath) => {
  const normalized = normalizeFilePath(filePath);

  if (!normalized) return undefined;

  const encodedPath = normalized.split("/").map(encodeURIComponent).join("/");

  return `${API_URL}/${encodedPath}`;
};

// ==========================================
// PRIVATE FILE DOWNLOAD URL
// ==========================================

export const getDownloadUrl = (filePath) => {
  const url = getFileUrl(filePath);

  return url ? `${url}?download=true` : undefined;
};

// ==========================================
// AUTHENTICATED FILE DOWNLOAD
// ==========================================

export const downloadPrivateFile = async (filePath, fileName) => {
  const url = getDownloadUrl(filePath);

  if (!url) {
    throw new Error("Invalid file path");
  }

  const response = await fetch(url, {
    method: "GET",
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    throw new Error("Unable to download file");
  }

  const blob = await response.blob();

  const objectUrl = URL.createObjectURL(blob);

  const link = document.createElement("a");

  link.href = objectUrl;

  link.download = fileName || normalizeFilePath(filePath).split("/").pop();

  document.body.appendChild(link);

  link.click();

  link.remove();

  setTimeout(() => {
    URL.revokeObjectURL(objectUrl);
  }, 1000);
};
