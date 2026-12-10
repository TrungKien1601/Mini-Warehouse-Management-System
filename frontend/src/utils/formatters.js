import { API_ORIGIN } from "../api/axiosClient";

export function formatCurrency(value) {
  const num = Number(value || 0);
  return new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatDateTime(value) {
  if (!value) return "—";
  return new Intl.DateTimeFormat("en-GB", {
    year: "numeric",
    month: "short",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function getImageUrl(imageUrl) {
  if (!imageUrl) return "";
  if (imageUrl.startsWith("http://") || imageUrl.startsWith("https://")) {
    return imageUrl;
  }
  return `${API_ORIGIN}${imageUrl}`;
}

export function extractErrorMessage(error, fallback = "Something went wrong") {
  const data = error?.response?.data;
  if (data?.errors?.length) {
    return data.errors.map((e) => e.message).join(", ");
  }
  return data?.message || error?.message || fallback;
}

export function getMovementBadgeClass(type) {
  if (type === "IN") return "bg-emerald-100 text-emerald-700";
  if (type === "OUT") return "bg-amber-100 text-amber-700";
  return "bg-indigo-100 text-indigo-700";
}
