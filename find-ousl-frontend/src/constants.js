export const CATEGORIES = [
  { value: 'ELECTRONICS', label: 'Electronics' },
  { value: 'DOCUMENTS', label: 'Documents & ID Cards' },
  { value: 'ACCESSORIES', label: 'Accessories (Bags, Wallets, Keys, Jewelry)' },
  { value: 'CLOTHING', label: 'Clothing' },
  { value: 'BOOKS', label: 'Books & Stationery' },
  { value: 'OTHER', label: 'Other' },
];

export const CATEGORY_LABELS = Object.fromEntries(CATEGORIES.map((c) => [c.value, c.label]));

export const CONTACT_METHODS = [
  { value: 'EMAIL', label: 'University Email' },
  { value: 'PHONE', label: 'Phone Call / SMS' },
  { value: 'WHATSAPP', label: 'WhatsApp' },
];

export const LOST_STATUS_STYLES = {
  ACTIVE: 'bg-blue-100 text-blue-800',
  POTENTIAL_MATCH: 'bg-amber-100 text-amber-800',
  CLAIMED: 'bg-green-100 text-green-800',
  ARCHIVED: 'bg-gray-200 text-gray-700',
};

export const FOUND_STATUS_STYLES = {
  AVAILABLE: 'bg-green-100 text-green-800',
  CLAIM_PENDING: 'bg-amber-100 text-amber-800',
  CLAIMED: 'bg-blue-100 text-blue-800',
  DISPOSED: 'bg-gray-200 text-gray-700',
};

export const CLAIM_STATUS_STYLES = {
  PENDING: 'bg-amber-100 text-amber-800',
  MORE_INFO_REQUESTED: 'bg-purple-100 text-purple-800',
  APPROVED: 'bg-green-100 text-green-800',
  REJECTED: 'bg-red-100 text-red-800',
  COLLECTED: 'bg-blue-100 text-blue-800',
  CANCELLED: 'bg-gray-200 text-gray-700',
};

export const formatStatus = (status) =>
  status ? status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()) : '';

export const formatDate = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleDateString();
};

export const formatDateTime = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? String(iso) : d.toLocaleString();
};

export const validateStrongPassword = (pwd) => {
  if (!pwd || pwd.length < 8) return 'Password must be at least 8 characters long';
  if (!/[A-Z]/.test(pwd)) return 'Password must contain at least one uppercase letter';
  if (!/[a-z]/.test(pwd)) return 'Password must contain at least one lowercase letter';
  if (!/\d/.test(pwd)) return 'Password must contain at least one number';
  if (!/[^\w\s]/.test(pwd)) return 'Password must contain at least one special character';
  return null;
};
