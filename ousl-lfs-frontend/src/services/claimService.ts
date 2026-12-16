import { apiClient, extractNumericId, resolvePhotoUrl } from "./apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  ClaimPayload,
  ClaimRecord,
  ClaimStatus,
  PickupSchedulePayload,
} from "@/types/claim";
import type {
  InAppNotification,
  NotificationPreferences,
} from "@/types/notification";

export interface BackendClaim {
  id: number;
  status: string;
  foundItem: {
    id: number;
    trackingNumber: string;
    category: string;
    categoryLabel?: string;
    description: string;
    foundLocation: string;
  };
  lostReportId?: number | null;
  lostTrackingNumber?: string | null;
  claimantName: string;
  claimantEmail: string;
  ownershipDescription: string;
  proofDetails?: string | null;
  contactPhone?: string | null;
  alternativeContact?: string | null;
  additionalInfo?: string | null;
  proofUrls?: string[];
  adminNote?: string | null;
  pickupLocation?: string | null;
  pickupTime?: string | null;
  pickupSlotEnd?: string | null;
  highValue?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export function mapBackendClaimStatus(raw: string): ClaimStatus {
  if (raw === "MORE_INFO_REQUESTED") return "INFO_REQUESTED";
  if (raw === "REJECTED" || raw === "CANCELLED") return "DENIED";
  if (raw === "APPROVED" || raw === "COLLECTED" || raw === "PENDING") {
    return raw;
  }
  return "PENDING";
}

export function mapBackendClaim(c: BackendClaim): ClaimRecord {
  let slot: string | undefined;
  if (c.pickupTime) {
    const startStr = new Date(c.pickupTime).toLocaleString();
    const endStr = c.pickupSlotEnd
      ? ` – ${new Date(c.pickupSlotEnd).toLocaleTimeString()}`
      : "";
    slot = `${startStr}${endStr}`;
  }

  return {
    id: `CLM-${String(c.id).padStart(4, "0")}`,
    rawId: c.id,
    foundItemId: `found-${c.foundItem.id}`,
    foundTrackingNumber: c.foundItem.trackingNumber,
    itemTitle: `${c.foundItem.categoryLabel || c.foundItem.category} — ${c.foundItem.description}`,
    status: mapBackendClaimStatus(c.status),
    adminNote: c.adminNote || undefined,
    submittedAt: c.createdAt,
    updatedAt: c.updatedAt || c.createdAt,
    pickupLocation: c.pickupLocation || undefined,
    pickupSlot: slot,
    claimantName: c.claimantName,
    claimantEmail: c.claimantEmail,
    ownershipDescription: c.ownershipDescription,
    proofDetails: c.proofDetails || undefined,
    additionalInfo: c.additionalInfo || undefined,
    proofUrls: (c.proofUrls || []).map(resolvePhotoUrl).filter(Boolean),
    highValue: c.highValue,
  };
}

export const claimService = {
  submitClaim: async (payload: ClaimPayload): Promise<ApiResponse<ClaimRecord>> => {
    const foundId = extractNumericId(payload.foundItemId);
    const fd = new FormData();
    fd.append("foundItemId", foundId);

    const ownershipText =
      payload.uniqueFeatures.trim().length >= 20
        ? payload.uniqueFeatures.trim()
        : `${payload.uniqueFeatures.trim()} | Contents: ${
            payload.securityAnswers?.exactContentsOrWallpaper || "N/A"
          }`;
    fd.append("ownershipDescription", ownershipText);

    const proofParts = [
      payload.securityAnswers?.purchaseOrSerialInfo
        ? `Serial/Receipt: ${payload.securityAnswers.purchaseOrSerialInfo}`
        : "",
      payload.securityAnswers?.exactContentsOrWallpaper
        ? `Contents/Security: ${payload.securityAnswers.exactContentsOrWallpaper}`
        : "",
    ]
      .filter(Boolean)
      .join(" | ");

    if (proofParts) fd.append("proofDetails", proofParts);
    if (payload.alternativeContact) {
      fd.append("contactPhone", payload.alternativeContact);
      fd.append("alternativeContact", payload.alternativeContact);
    }
    (payload.proofFiles || []).forEach((f) => fd.append("photos", f));

    const { data } = await apiClient.post<BackendClaim>("/claims", fd);
    return {
      success: true,
      message: "Claim submitted successfully.",
      data: mapBackendClaim(data),
    };
  },

  getMyClaims: async (): Promise<ApiResponse<ClaimRecord[]>> => {
    const { data } = await apiClient.get<BackendClaim[]>("/claims/my");
    return {
      success: true,
      message: "OK",
      data: (Array.isArray(data) ? data : []).map(mapBackendClaim),
    };
  },

  submitAdditionalInfo: async (
    claimId: string,
    additionalInfo: string,
    files?: File[]
  ): Promise<ApiResponse<ClaimRecord>> => {
    const numId = extractNumericId(claimId);
    const fd = new FormData();
    fd.append("additionalInfo", additionalInfo);
    (files || []).forEach((f) => fd.append("photos", f));
    const { data } = await apiClient.patch<BackendClaim>(
      `/claims/${numId}/info`,
      fd
    );
    return {
      success: true,
      message: "Additional verification submitted.",
      data: mapBackendClaim(data),
    };
  },

  schedulePickup: async (
    payload: PickupSchedulePayload
  ): Promise<ApiResponse<ClaimRecord>> => {
    const numId = extractNumericId(payload.claimId);
    const { data } = await apiClient.patch<BackendClaim>(
      `/claims/${numId}/pickup`,
      {
        pickupLocation: payload.pickupLocation,
        slotStart: payload.slotStart,
        slotEnd: payload.slotEnd || null,
      }
    );
    return {
      success: true,
      message: "Pickup scheduled.",
      data: mapBackendClaim(data),
    };
  },

  getNotificationPreferences: async (): Promise<ApiResponse<NotificationPreferences>> => {
    const { data } = await apiClient.get<NotificationPreferences>(
      "/notifications/preferences"
    );
    return { success: true, message: "OK", data };
  },

  updateNotificationPreferences: async (
    payload: NotificationPreferences
  ): Promise<ApiResponse<NotificationPreferences>> => {
    const { data } = await apiClient.put<NotificationPreferences>(
      "/notifications/preferences",
      payload
    );
    return { success: true, message: "Preferences saved.", data };
  },

  getNotifications: async (): Promise<ApiResponse<InAppNotification[]>> => {
    const { data } = await apiClient.get<{ content: InAppNotification[] }>(
      "/notifications",
      { params: { page: 0, size: 25 } }
    );
    return { success: true, message: "OK", data: data.content || [] };
  },

  getUnreadCount: async (): Promise<number> => {
    const { data } = await apiClient.get<{ count: number }>(
      "/notifications/unread-count"
    );
    return data.count ?? 0;
  },

  markNotificationRead: async (id: number): Promise<void> => {
    await apiClient.patch(`/notifications/${id}/read`);
  },

  markAllNotificationsRead: async (): Promise<void> => {
    await apiClient.patch("/notifications/read-all");
  },
};
