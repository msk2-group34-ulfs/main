// Predefined categories, OUSL locations, and status metadata (FR5-FR12)
export const ITEM_CATEGORIES = [
  "Electronics & Gadgets",
  "Student / Staff ID Cards",
  "Books & Stationery",
  "Wallets, Purses & Cash",
  "Keys & Access Cards",
  "Bags & Backpacks",
  "Clothing & Umbrellas",
  "Jewelry & Watches",
  "Lab & Engineering Equipment",
  "Other",
] as const;

export const OUSL_LOCATIONS = [
  "Nawala Main Campus — Main Library",
  "Nawala Main Campus — Main Hall / Auditorium",
  "Nawala Main Campus — Engineering Faculty / ECL Lab",
  "Nawala Main Campus — Cafeteria & Canteen",
  "Nawala Main Campus — Administrative Building",
  "Kandy Regional Center",
  "Matara Regional Center",
  "Anuradhapura Regional Center",
  "Batticaloa Regional Center",
  "Jaffna Regional Center",
  "Kurunegala / Matale / Badulla / Ratnapura Center",
  "Other Study Center",
] as const;

export const ITEM_STATUS_LABELS: Record<
  string,
  { label: string; badgeClass: string }
> = {
  ACTIVE: { label: "Active", badgeClass: "bg-blue-50 text-[#0b3b6e]" },
  POTENTIAL_MATCH: {
    label: "Potential Match",
    badgeClass: "bg-amber-50 text-amber-800 border border-amber-200",
  },
  CLAIM_PENDING: {
    label: "Claim Pending",
    badgeClass: "bg-purple-50 text-purple-700",
  },
  CLAIMED: { label: "Claimed", badgeClass: "bg-emerald-50 text-emerald-700" },
  ARCHIVED: { label: "Archived", badgeClass: "bg-slate-100 text-slate-600" },
  DISPOSED: { label: "Disposed", badgeClass: "bg-red-50 text-red-700" },
};