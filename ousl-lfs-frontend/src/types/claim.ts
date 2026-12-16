// Claim submission, verification, and pickup contracts (FR13-FR15, FR17, FR21)
export type ClaimStatus =
  | "PENDING"
  | "INFO_REQUESTED"
  | "APPROVED"
  | "DENIED"
  | "COLLECTED";

export interface ClaimPayload {
  foundItemId: string;
  uniqueFeatures: string;
  securityAnswers: Record<string, string>;
  alternativeContact?: string;
  proofFiles?: File[];
  isDraft?: boolean;
}

export interface PickupSchedulePayload {
  claimId: string;
  pickupLocation: string;
  slotStart: string;
  slotEnd: string;
}

export interface ClaimRecord {
  id: string;
  rawId?: number;
  foundItemId: string;
  foundTrackingNumber?: string;
  itemTitle: string;
  status: ClaimStatus;
  adminNote?: string;
  submittedAt: string;
  updatedAt: string;
  pickupLocation?: string;
  pickupSlot?: string;
  claimantName?: string;
  claimantEmail?: string;
  ownershipDescription?: string;
  proofDetails?: string;
  additionalInfo?: string;
  proofUrls?: string[];
  highValue?: boolean;
}
