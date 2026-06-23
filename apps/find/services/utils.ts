import { makeSseApi } from "./sse";
import {
  apiBaseUrl,
  serverBaseUrl,
  AUTHINFO_KEY,
  apiWithAuth,
  apiWithoutAuth,
  setNetworkErrorHandler,
  setNetworkSuccessHandler,
} from "./apiConfig";

export {
  AUTHINFO_KEY,
  apiBaseUrl,
  serverBaseUrl,
  apiWithAuth,
  apiWithoutAuth,
  setNetworkErrorHandler,
  setNetworkSuccessHandler,
};

export const resolveImageUrl = (imageInput?: string | { url?: string } | null) => {
  if (!imageInput) return undefined;

  let imagePath: string;
  if (typeof imageInput === 'object' && imageInput !== null) {
    if (imageInput.url) {
      imagePath = imageInput.url;
    } else {
      return undefined;
    }
  } else if (typeof imageInput === 'string') {
    imagePath = imageInput.trim();
  } else {
    return undefined;
  }

  if (
    !imagePath ||
    imagePath === 'null' ||
    imagePath === 'undefined' ||
    imagePath === 'none' ||
    imagePath.toLowerCase().includes('placeholder') ||
    imagePath.toLowerCase().includes('default')
  ) {
    return undefined;
  }

  if (imagePath.startsWith("http") || imagePath.startsWith("file")) return imagePath;
  // If it's a short string (e.g. emoji), return as is (but callers need to handle text vs image)
  if (imagePath.length < 5 && !imagePath.includes("/")) return imagePath;

  if (imagePath.startsWith("/")) {
    return `${serverBaseUrl}${imagePath}`;
  }
  return `${serverBaseUrl}/${imagePath}`;
};

/**
 * Calculate stock status consistently across the application
 * @param quantity - Current stock quantity
 * @param thresholdLow - Low stock threshold (default: 5)
 * @param status - Optional status string from API (e.g., "OUT_OF_STOCK", "LOW_STOCK", "IN_STOCK")
 * @returns Object with status, label, color, and background color
 */
export type StockStatus = "IN_STOCK" | "LOW_STOCK" | "OUT_OF_STOCK";

export interface StockStatusInfo {
  status: StockStatus;
  label: string;
  color: string;
  bgColor: string;
  isInStock: boolean;
  isLowStock: boolean;
  isOutOfStock: boolean;
}

export function calculateStockStatus(
  quantity: number = 0,
  thresholdLow: number = 5,
  status?: string | null
): StockStatusInfo {
  const qty = Number(quantity ?? 0);
  const threshold = Number(thresholdLow ?? 5);

  // If status is provided from API, use it (normalize it first)
  let finalStatus: StockStatus;
  if (status) {
    const normalizedStatus = status.toString().toUpperCase().trim();
    if (normalizedStatus.includes("OUT") || normalizedStatus === "OUT_OF_STOCK") {
      finalStatus = "OUT_OF_STOCK";
    } else if (normalizedStatus.includes("LOW") || normalizedStatus === "LOW_STOCK") {
      finalStatus = "LOW_STOCK";
    } else {
      finalStatus = "IN_STOCK";
    }
  } else {
    // Derive status from quantity and threshold
    if (qty === 0) {
      finalStatus = "OUT_OF_STOCK";
    } else if (qty <= threshold) {
      finalStatus = "LOW_STOCK";
    } else {
      finalStatus = "IN_STOCK";
    }
  }

  // Generate label, color, and background color
  const label =
    finalStatus === "IN_STOCK"
      ? "In Stock"
      : finalStatus === "LOW_STOCK"
      ? "Low Stock"
      : "Out of Stock";

  const color =
    finalStatus === "OUT_OF_STOCK"
      ? "#EF4444" // Red
      : finalStatus === "LOW_STOCK"
      ? "#F59E0B" // Yellow/Orange
      : "#10B981"; // Green

  const bgColor =
    finalStatus === "OUT_OF_STOCK"
      ? "#FEE2E2" // Light red
      : finalStatus === "LOW_STOCK"
      ? "#FEF3C7" // Light yellow
      : "#DCFCE7"; // Light green

  return {
    status: finalStatus,
    label,
    color,
    bgColor,
    isInStock: finalStatus === "IN_STOCK" || finalStatus === "LOW_STOCK",
    isLowStock: finalStatus === "LOW_STOCK",
    isOutOfStock: finalStatus === "OUT_OF_STOCK",
  };
}

export const sseWithAuth = makeSseApi(true);
