import axios, { AxiosError, InternalAxiosRequestConfig } from "axios";
import type { ApiError } from "@/types/api";

const RAW_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8080/api";

export const API_BASE_URL = RAW_BASE.replace(/\/$/, "");
export const API_ORIGIN = API_BASE_URL.replace(/\/api(?:\/v\d+)?$/, "");

export function resolvePhotoUrl(path?: string | null): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) return path;
  return `${API_ORIGIN}${path.startsWith("/") ? path : `/${path}`}`;
}

export function extractNumericId(id: string | number): string {
  const str = String(id).trim();
  const match = str.match(/(\d+)$/);
  return match ? match[1] : str;
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("auth_token");
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string> }>) => {
    const status = error.response?.status ?? 500;
    const reqUrl = error.config?.url || "";

    if (
      status === 401 &&
      typeof window !== "undefined" &&
      !reqUrl.includes("/auth/")
    ) {
      window.localStorage.removeItem("auth_token");
      window.localStorage.removeItem("auth_user");
    }

    const normalizedError: ApiError = {
      statusCode: status,
      message:
        error.response?.data?.message ||
        error.message ||
        "Unexpected network error occurred.",
      fieldErrors: error.response?.data?.errors,
    };
    return Promise.reject(normalizedError);
  }
);
