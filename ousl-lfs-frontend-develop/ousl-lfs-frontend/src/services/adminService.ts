import { apiClient, extractNumericId, resolvePhotoUrl } from "./apiClient";
import { mapBackendClaim, type BackendClaim } from "./claimService";
import type { ApiResponse } from "@/types/api";
import type { ClaimRecord, ClaimStatus } from "@/types/claim";
import type { ItemRecord, ItemStatus } from "@/types/item";
import type { BulkCommunicationPayload } from "@/types/notification";

export interface AdminStats {
  totalUsers: number;
  lostTotal: number;
  lostActive: number;
  foundTotal: number;
  foundAvailable: number;
  claimsPending: number;
  claimsApproved: number;
  claimsCollected: number;
  claimsRejected: number;
  recoveryRate: number;
  avgResolutionHours: number;
  foundByCategory: Record<string, number>;
  lostByCategory: Record<string, number>;
}

function mapAdminItem(raw: ItemRecord): ItemRecord {
  return {
    ...raw,
    photoUrls: (raw.photoUrls || []).map(resolvePhotoUrl).filter(Boolean),
  };
}

export const adminService = {
  getStats: async (): Promise<ApiResponse<AdminStats>> => {
    const { data } = await apiClient.get<AdminStats>("/admin/stats");
    return { success: true, message: "OK", data };
  },

  getAllInventory: async (params?: {
    status?: ItemStatus;
    location?: string;
    category?: string;
    q?: string;
  }): Promise<ApiResponse<ItemRecord[]>> => {
    const { data } = await apiClient.get<ItemRecord[]>("/admin/inventory", {
      params,
    });
    return {
      success: true,
      message: "OK",
      data: (Array.isArray(data) ? data : []).map(mapAdminItem),
    };
  },

  updateItemStatus: async (
    id: string,
    status: ItemStatus,
    adminNote?: string
  ): Promise<ApiResponse<ItemRecord>> => {
    const { data } = await apiClient.patch<ItemRecord>(
      `/admin/inventory/${id}/status`,
      { status, adminNote }
    );
    return {
      success: true,
      message: "Status updated.",
      data: mapAdminItem(data),
    };
  },

  getPendingClaims: async (status?: string): Promise<ApiResponse<ClaimRecord[]>> => {
    const { data } = await apiClient.get<{ content: BackendClaim[] }>(
      "/admin/claims",
      {
        params: {
          page: 0,
          size: 50,
          ...(status ? { status } : {}),
        },
      }
    );
    return {
      success: true,
      message: "OK",
      data: (data.content || []).map(mapBackendClaim),
    };
  },

  reviewClaim: async (
    claimId: string,
    decision: Extract<ClaimStatus, "APPROVED" | "INFO_REQUESTED" | "DENIED">,
    adminNote: string,
    pickupLocation?: string
  ): Promise<ApiResponse<ClaimRecord>> => {
    const numId = extractNumericId(claimId);
    const { data } = await apiClient.patch<BackendClaim>(
      `/admin/claims/${numId}/review`,
      { decision, adminNote, pickupLocation }
    );
    return {
      success: true,
      message: "Claim updated.",
      data: mapBackendClaim(data),
    };
  },

  markClaimCollected: async (claimId: string): Promise<ApiResponse<ClaimRecord>> => {
    const numId = extractNumericId(claimId);
    const { data } = await apiClient.patch<BackendClaim>(
      `/admin/claims/${numId}/collected`
    );
    return {
      success: true,
      message: "Marked as collected.",
      data: mapBackendClaim(data),
    };
  },

  sendBulkCommunication: async (
    payload: BulkCommunicationPayload
  ): Promise<ApiResponse<{ queuedCount: number }>> => {
    const { data } = await apiClient.post<{
      message: string;
      queuedCount: number;
    }>("/admin/communications", payload);
    return {
      success: true,
      message: data.message,
      data: { queuedCount: data.queuedCount ?? 0 },
    };
  },

  exportReport: async (params: {
    period: "DAILY" | "WEEKLY" | "MONTHLY";
    format: "CSV" | "PDF";
    dateFrom: string;
    dateTo: string;
  }): Promise<Blob> => {
    const { data } = await apiClient.get<Blob>("/admin/reports/export", {
      params,
      responseType: "blob",
    });
    return data;
  },
};
