import { apiClient } from "./apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  AuthSession,
  LoginPayload,
  RegisterPayload,
  User,
  UserRole,
} from "@/types/auth";

interface BackendLoginResponse {
  id?: number;
  token: string;
  role: string;
  fullName: string;
  email: string;
  universityId?: string | null;
  verified?: boolean;
  expiresInSeconds?: number;
}

interface BackendProfileResponse {
  id: number;
  email: string;
  fullName: string;
  universityId?: string | null;
  role: string;
  phone?: string | null;
  emailNotifications: boolean;
  verified?: boolean;
}

export const authService = {
  register: async (payload: RegisterPayload): Promise<ApiResponse<{ userId: string }>> => {
    const { data } = await apiClient.post<{ message: string; userId?: string }>(
      "/auth/register",
      {
        fullName: payload.fullName,
        email: payload.email,
        universityId: payload.universityId,
        password: payload.password,
        role: payload.role,
      }
    );
    return {
      success: true,
      message: data.message,
      data: { userId: data.userId || "" },
    };
  },

  verifyEmail: async (token: string): Promise<ApiResponse<null>> => {
    const { data } = await apiClient.get<{ message: string }>("/auth/verify", {
      params: { token },
    });
    return { success: true, message: data.message, data: null };
  },

  resendVerification: async (email: string): Promise<ApiResponse<null>> => {
    const { data } = await apiClient.post<{ message: string }>(
      "/auth/resend-verification",
      { email }
    );
    return { success: true, message: data.message, data: null };
  },

  login: async (payload: LoginPayload): Promise<ApiResponse<AuthSession>> => {
    const { data } = await apiClient.post<BackendLoginResponse>("/auth/login", {
      email: payload.email,
      password: payload.password,
      ...(payload.role ? { role: payload.role } : {}),
    });

    const user: User = {
      id: String(data.id ?? ""),
      fullName: data.fullName,
      email: data.email,
      universityId: data.universityId || "",
      role: (data.role?.toUpperCase() as UserRole) || "STUDENT",
      isVerified: data.verified ?? true,
    };

    return {
      success: true,
      message: "Signed in successfully.",
      data: {
        accessToken: data.token,
        expiresInSeconds: data.expiresInSeconds ?? 7200,
        user,
      },
    };
  },

  getProfile: async (): Promise<ApiResponse<User & { phone?: string; emailNotifications: boolean }>> => {
    const { data } = await apiClient.get<BackendProfileResponse>("/user/me");
    return {
      success: true,
      message: "OK",
      data: {
        id: String(data.id),
        fullName: data.fullName,
        email: data.email,
        universityId: data.universityId || "",
        role: (data.role?.toUpperCase() as UserRole) || "STUDENT",
        isVerified: data.verified ?? true,
        phone: data.phone || "",
        emailNotifications: data.emailNotifications,
      },
    };
  },

  requestPasswordReset: async (email: string): Promise<ApiResponse<null>> => {
    const { data } = await apiClient.post<{ message: string }>(
      "/auth/password/forgot",
      { email }
    );
    return { success: true, message: data.message, data: null };
  },

  resetPassword: async (token: string, newPassword: string): Promise<ApiResponse<null>> => {
    const { data } = await apiClient.post<{ message: string }>(
      "/auth/password/reset",
      { token, newPassword }
    );
    return { success: true, message: data.message, data: null };
  },

  logout: async (): Promise<ApiResponse<null>> => {
    const { data } = await apiClient.post<{ message: string }>("/auth/logout");
    return { success: true, message: data.message, data: null };
  },
};
