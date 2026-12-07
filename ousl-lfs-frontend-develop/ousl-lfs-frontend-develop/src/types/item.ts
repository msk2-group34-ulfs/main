// Lost/found items, search filters, and match types (FR5-FR12, FR16)
export type ItemType = "LOST" | "FOUND";

export type ItemStatus =
  | "ACTIVE"
  | "POTENTIAL_MATCH"
  | "CLAIM_PENDING"
  | "CLAIMED"
  | "ARCHIVED"
  | "DISPOSED";

export type CustodyStatus = "SELF_HELD" | "CAMPUS_OFFICE";
export type MatchConfidence = "HIGH" | "MEDIUM" | "LOW";

export interface LostItemPayload {
  category: string;
  description: string;
  location: string;
  occurredAt: string;
  photos?: File[];
  serialNumber?: string;
  distinguishingFeatures?: string;
  estimatedValue?: number;
  rewardAmount?: number;
}

export interface FoundItemPayload {
  category: string;
  description: string;
  foundLocation: string;
  foundAt: string;
  custodyStatus: CustodyStatus;
  holdingLocationDetails: string;
  availabilityWindows?: string;
  preferredContactMethod?: "EMAIL" | "PHONE" | "IN_APP";
  photos?: File[];
}

export interface ItemRecord {
  id: string;
  trackingNumber: string;
  type: ItemType;
  category: string;
  description: string;
  location: string;
  occurredAt: string;
  status: ItemStatus;
  photoUrls: string[];
  createdAt: string;
  updatedAt: string;
  owner?: boolean;
  canClaim?: boolean;
  myClaimId?: string | null;
  editable?: boolean;
  matchCount?: number;
  serialNumber?: string;
  distinguishingFeatures?: string;
  estimatedValue?: number;
  rewardAmount?: number;
  custodyStatus?: CustodyStatus;
  holdingLocationDetails?: string;
  availabilityWindows?: string;
  preferredContactMethod?: string;
}

export interface ItemSearchFilters {
  query?: string;
  categories?: string[];
  location?: string;
  dateFrom?: string;
  dateTo?: string;
  sortBy?: "relevance" | "date" | "location";
  page?: number;
  pageSize?: number;
}

export interface MatchSuggestion {
  matchId: string;
  lostItemId: string;
  lostTrackingNumber?: string;
  foundItem: ItemRecord;
  similarityScore: number;
  confidence: MatchConfidence;
  userRating?: MatchConfidence | null;
  dismissed: boolean;
}
