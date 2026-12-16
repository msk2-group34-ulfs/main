import { apiClient, extractNumericId, resolvePhotoUrl } from "./apiClient";
import type { ApiResponse } from "@/types/api";
import type {
  CustodyStatus,
  FoundItemPayload,
  ItemRecord,
  ItemSearchFilters,
  ItemStatus,
  LostItemPayload,
  MatchConfidence,
  MatchSuggestion,
} from "@/types/item";

interface BackendPage<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

interface BackendFoundItem {
  id: number;
  trackingNumber: string;
  category: string;
  categoryLabel?: string;
  description: string;
  foundLocation: string;
  foundAt: string;
  status: string;
  photoUrls?: string[];
  createdAt?: string;
  possessionStatus?: string | null;
  holdingLocationDetails?: string | null;
  availabilityTimes?: string | null;
  preferredContactMethod?: string | null;
  owner?: boolean;
  canClaim?: boolean;
  myClaimId?: number | null;
}

interface BackendLostItem {
  id: number;
  trackingNumber: string;
  category: string;
  categoryLabel?: string;
  description: string;
  lostLocation: string;
  lostAt: string;
  status: string;
  createdAt?: string;
  serialNumberOrMarkings?: string | null;
  distinguishingFeatures?: string | null;
  estimatedValue?: number | null;
  rewardAmount?: number | null;
  photoUrls?: string[];
  matchCount?: number;
  editable?: boolean;
  owner?: boolean;
}

interface BackendMatchResult {
  matchId: number;
  lostItemId?: number;
  lostTrackingNumber?: string;
  score: number;
  likelihood: MatchConfidence;
  userRating?: MatchConfidence | null;
  dismissed: boolean;
  createdAt?: string;
  item: {
    id: number;
    trackingNumber: string;
    category: string;
    categoryLabel?: string;
    description: string;
    location: string;
    dateTime: string;
    photoUrls?: string[];
    type: "FOUND" | "LOST";
    status: string;
  };
}

function mapFoundStatus(raw: string): ItemStatus {
  if (raw === "AVAILABLE") return "ACTIVE";
  if (
    raw === "CLAIM_PENDING" ||
    raw === "CLAIMED" ||
    raw === "ARCHIVED" ||
    raw === "DISPOSED"
  ) {
    return raw;
  }
  return "ACTIVE";
}

function mapFoundToRecord(f: BackendFoundItem): ItemRecord {
  const created = f.createdAt || f.foundAt;
  return {
    id: `found-${f.id}`,
    trackingNumber: f.trackingNumber,
    type: "FOUND",
    category: f.categoryLabel || f.category,
    description: f.description,
    location: f.foundLocation,
    occurredAt: f.foundAt,
    status: mapFoundStatus(f.status),
    photoUrls: (f.photoUrls || []).map(resolvePhotoUrl).filter(Boolean),
    createdAt: created,
    updatedAt: created,
    owner: f.owner,
    canClaim: f.canClaim,
    myClaimId: f.myClaimId ? `CLM-${f.myClaimId}` : null,
    custodyStatus:
      f.possessionStatus === "SELF" ? "SELF_HELD" : "CAMPUS_OFFICE",
    holdingLocationDetails: f.holdingLocationDetails || undefined,
    availabilityWindows: f.availabilityTimes || undefined,
    preferredContactMethod: f.preferredContactMethod || undefined,
  };
}

function mapLostToRecord(l: BackendLostItem): ItemRecord {
  const created = l.createdAt || l.lostAt;
  return {
    id: `lost-${l.id}`,
    trackingNumber: l.trackingNumber,
    type: "LOST",
    category: l.categoryLabel || l.category,
    description: l.description,
    location: l.lostLocation,
    occurredAt: l.lostAt,
    status: (l.status as ItemStatus) || "ACTIVE",
    photoUrls: (l.photoUrls || []).map(resolvePhotoUrl).filter(Boolean),
    createdAt: created,
    updatedAt: created,
    owner: l.owner,
    editable: l.editable,
    matchCount: l.matchCount,
    serialNumber: l.serialNumberOrMarkings || undefined,
    distinguishingFeatures: l.distinguishingFeatures || undefined,
    estimatedValue: l.estimatedValue ?? undefined,
    rewardAmount: l.rewardAmount ?? undefined,
  };
}

function splitDateTime(isoOrLocal: string): { date: string; time?: string } {
  if (!isoOrLocal) {
    const today = new Date().toISOString().slice(0, 10);
    return { date: today };
  }
  if (isoOrLocal.includes("T")) {
    const [d, t] = isoOrLocal.split("T");
    return { date: d, time: t ? t.slice(0, 5) : undefined };
  }
  return { date: isoOrLocal };
}

export const itemService = {
  reportLost: async (payload: LostItemPayload): Promise<ApiResponse<ItemRecord>> => {
    const { date, time } = splitDateTime(payload.occurredAt);
    const fd = new FormData();
    fd.append("category", payload.category);
    fd.append("description", payload.description);
    fd.append("lostLocation", payload.location);
    fd.append("lostDate", date);
    if (time) fd.append("lostTime", time);
    if (payload.serialNumber) fd.append("serialNumberOrMarkings", payload.serialNumber);
    if (payload.distinguishingFeatures) {
      fd.append("distinguishingFeatures", payload.distinguishingFeatures);
    }
    if (payload.estimatedValue !== undefined) {
      fd.append("estimatedValue", String(payload.estimatedValue));
    }
    if (payload.rewardAmount !== undefined) {
      fd.append("rewardAmount", String(payload.rewardAmount));
    }
    (payload.photos || []).forEach((file) => fd.append("photos", file));

    const { data } = await apiClient.post<BackendLostItem>("/lost-items", fd);
    return {
      success: true,
      message: "Lost item report created.",
      data: mapLostToRecord(data),
    };
  },

  updateLostItem: async (
    id: string,
    payload: Partial<LostItemPayload>
  ): Promise<ApiResponse<ItemRecord>> => {
    const numId = extractNumericId(id);
    const fd = new FormData();
    if (payload.description) fd.append("description", payload.description);
    if (payload.location) fd.append("lostLocation", payload.location);
    if (payload.serialNumber !== undefined) {
      fd.append("serialNumberOrMarkings", payload.serialNumber);
    }
    if (payload.distinguishingFeatures !== undefined) {
      fd.append("distinguishingFeatures", payload.distinguishingFeatures);
    }
    if (payload.estimatedValue !== undefined) {
      fd.append("estimatedValue", String(payload.estimatedValue));
    }
    if (payload.rewardAmount !== undefined) {
      fd.append("rewardAmount", String(payload.rewardAmount));
    }
    (payload.photos || []).forEach((file) => fd.append("photos", file));

    const { data } = await apiClient.patch<BackendLostItem>(
      `/lost-items/${numId}/details`,
      fd
    );
    return {
      success: true,
      message: "Lost item details updated.",
      data: mapLostToRecord(data),
    };
  },

  cancelLostItem: async (id: string): Promise<ApiResponse<null>> => {
    const numId = extractNumericId(id);
    const { data } = await apiClient.patch<{ message: string }>(
      `/lost-items/my/${numId}/cancel`
    );
    return { success: true, message: data.message, data: null };
  },

  getMyLostItems: async (): Promise<ApiResponse<ItemRecord[]>> => {
    const { data } = await apiClient.get<BackendPage<BackendLostItem>>(
      "/lost-items/my",
      { params: { page: 0, size: 50 } }
    );
    return {
      success: true,
      message: "OK",
      data: (data.content || []).map(mapLostToRecord),
    };
  },

  getMyFoundItems: async (): Promise<ApiResponse<ItemRecord[]>> => {
    const { data } = await apiClient.get<BackendPage<BackendFoundItem>>(
      "/found-items/my",
      { params: { page: 0, size: 50 } }
    );
    return {
      success: true,
      message: "OK",
      data: (data.content || []).map(mapFoundToRecord),
    };
  },

  reportFound: async (payload: FoundItemPayload): Promise<ApiResponse<ItemRecord>> => {
    const { date, time } = splitDateTime(payload.foundAt);
    const fd = new FormData();
    fd.append("category", payload.category);
    fd.append("description", payload.description);
    fd.append("foundLocation", payload.foundLocation);
    fd.append("foundDate", date);
    if (time) fd.append("foundTime", time);
    fd.append(
      "possessionStatus",
      payload.custodyStatus === "SELF_HELD" ? "SELF" : "OFFICE"
    );
    fd.append("holdingLocationDetails", payload.holdingLocationDetails);
    if (payload.availabilityWindows) {
      fd.append("availabilityTimes", payload.availabilityWindows);
    }
    if (payload.preferredContactMethod) {
      fd.append("preferredContactMethod", payload.preferredContactMethod);
    }
    (payload.photos || []).forEach((file) => fd.append("photos", file));

    const { data } = await apiClient.post<{
      id: number;
      trackingNumber: string;
      matchCount: number;
      message: string;
    }>("/found-items", fd);

    return {
      success: true,
      message: data.message,
      data: {
        id: `found-${data.id}`,
        trackingNumber: data.trackingNumber,
        type: "FOUND",
        category: payload.category,
        description: payload.description,
        location: payload.foundLocation,
        occurredAt: payload.foundAt || new Date().toISOString(),
        status: "ACTIVE",
        photoUrls: [],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        matchCount: data.matchCount,
      },
    };
  },

  updateFoundCustody: async (
    id: string,
    payload: {
      custodyStatus: CustodyStatus;
      holdingLocationDetails: string;
      availabilityWindows?: string;
    }
  ): Promise<ApiResponse<ItemRecord>> => {
    const numId = extractNumericId(id);
    const { data } = await apiClient.patch<BackendFoundItem>(
      `/found-items/${numId}/location`,
      {
        possessionStatus:
          payload.custodyStatus === "SELF_HELD" ? "SELF" : "OFFICE",
        holdingLocationDetails: payload.holdingLocationDetails,
        availabilityTimes: payload.availabilityWindows || "",
      }
    );
    return {
      success: true,
      message: "Custody updated.",
      data: mapFoundToRecord(data),
    };
  },

  getRecentFound: async (limit = 4): Promise<ApiResponse<ItemRecord[]>> => {
    const { data } = await apiClient.get<BackendFoundItem[]>(
      "/found-items/recent",
      { params: { limit } }
    );
    return {
      success: true,
      message: "OK",
      data: (Array.isArray(data) ? data : []).map(mapFoundToRecord),
    };
  },

  searchItems: async (filters: ItemSearchFilters): Promise<ApiResponse<ItemRecord[]>> => {
    const buildSearchParams = (sortFieldDate: string, sortFieldLoc: string) => {
      const p = new URLSearchParams();
      if (filters.query) p.append("q", filters.query);
      (filters.categories || []).forEach((c) => p.append("category", c));
      if (filters.location) p.append("location", filters.location);
      if (filters.dateFrom) p.append("from", filters.dateFrom);
      if (filters.dateTo) p.append("to", filters.dateTo);
      p.append("page", String(filters.page ?? 0));
      p.append("size", String(filters.pageSize ?? 50));
      if (filters.sortBy === "location") p.append("sort", `${sortFieldLoc},asc`);
      else if (filters.sortBy === "relevance") p.append("sort", "relevance");
      else p.append("sort", `${sortFieldDate},desc`);
      return p.toString();
    };

    const [foundRes, lostRes] = await Promise.all([
      apiClient.get<BackendPage<BackendFoundItem>>(
        `/found-items/search?${buildSearchParams("foundAt", "foundLocation")}`
      ),
      apiClient
        .get<BackendPage<BackendLostItem>>(
          `/lost-items/search?${buildSearchParams("lostAt", "lostLocation")}`
        )
        .catch(() => ({ data: { content: [] as BackendLostItem[] } })),
    ]);

    const combined: ItemRecord[] = [
      ...(foundRes.data.content || []).map(mapFoundToRecord),
      ...(lostRes.data.content || []).map(mapLostToRecord),
    ];

    return {
      success: true,
      message: "OK",
      data: combined,
    };
  },

  getItemById: async (id: string): Promise<ApiResponse<ItemRecord>> => {
    const numId = extractNumericId(id);
    if (id.startsWith("lost-")) {
      const { data } = await apiClient.get<BackendLostItem>(
        `/lost-items/${numId}`
      );
      return { success: true, message: "OK", data: mapLostToRecord(data) };
    }

    try {
      const { data } = await apiClient.get<BackendFoundItem>(
        `/found-items/${numId}`
      );
      return { success: true, message: "OK", data: mapFoundToRecord(data) };
    } catch (err) {
      if (!id.startsWith("found-")) {
        const { data } = await apiClient.get<BackendLostItem>(
          `/lost-items/${numId}`
        );
        return { success: true, message: "OK", data: mapLostToRecord(data) };
      }
      throw err;
    }
  },

  getMatchSuggestions: async (): Promise<ApiResponse<MatchSuggestion[]>> => {
    const { data } = await apiClient.get<BackendMatchResult[]>("/matches");
    const mapped: MatchSuggestion[] = (Array.isArray(data) ? data : []).map(
      (m) => ({
        matchId: String(m.matchId),
        lostItemId: `lost-${m.lostItemId ?? ""}`,
        lostTrackingNumber: m.lostTrackingNumber,
        similarityScore: m.score,
        confidence: (m.userRating || m.likelihood || "MEDIUM") as MatchConfidence,
        userRating: m.userRating ?? null,
        dismissed: m.dismissed,
        foundItem: {
          id: `found-${m.item.id}`,
          trackingNumber: m.item.trackingNumber,
          type: "FOUND",
          category: m.item.categoryLabel || m.item.category,
          description: m.item.description,
          location: m.item.location,
          occurredAt: m.item.dateTime,
          status: mapFoundStatus(m.item.status),
          photoUrls: (m.item.photoUrls || []).map(resolvePhotoUrl).filter(Boolean),
          createdAt: m.createdAt || m.item.dateTime,
          updatedAt: m.createdAt || m.item.dateTime,
        },
      })
    );
    return { success: true, message: "OK", data: mapped };
  },

  rateMatch: async (
    matchId: string,
    payload: { confidence?: MatchConfidence; dismissed?: boolean }
  ): Promise<ApiResponse<null>> => {
    const numId = extractNumericId(matchId);
    const { data } = await apiClient.patch<{ message: string }>(
      `/matches/${numId}/feedback`,
      payload
    );
    return { success: true, message: data.message, data: null };
  },
};
