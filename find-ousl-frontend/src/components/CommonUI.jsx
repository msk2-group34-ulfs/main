import {
  Laptop,
  FileText,
  Briefcase,
  Shirt,
  BookOpen,
  Package,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import {
  LOST_STATUS_CONFIG,
  FOUND_STATUS_CONFIG,
  CLAIM_STATUS_CONFIG,
  LIKELIHOOD_CONFIG,
} from '../constants';

const STATUS_MAPS = {
  lost: LOST_STATUS_CONFIG,
  found: FOUND_STATUS_CONFIG,
  claim: CLAIM_STATUS_CONFIG,
  likelihood: LIKELIHOOD_CONFIG,
};

export function StatusBadge({ type = 'found', status }) {
  const map = STATUS_MAPS[type] || {};
  const info = map[status] || {
    label: status || 'Unknown',
    className: 'bg-gray-100 text-gray-800',
  };
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${info.className}`}
    >
      {info.label}
    </span>
  );
}

export function CategoryIcon({ category, className = 'w-12 h-12 text-primary/60' }) {
  switch (category) {
    case 'ELECTRONICS':
      return <Laptop className={className} />;
    case 'DOCUMENTS':
      return <FileText className={className} />;
    case 'ACCESSORIES':
      return <Briefcase className={className} />;
    case 'CLOTHING':
      return <Shirt className={className} />;
    case 'BOOKS':
      return <BookOpen className={className} />;
    default:
      return <Package className={className} />;
  }
}

export function Pagination({ page, totalPages, totalElements, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 mt-6 pt-4 border-t border-gray-200">
      <p className="text-sm text-gray-600">
        Page <span className="font-semibold">{page + 1}</span> of{' '}
        <span className="font-semibold">{totalPages}</span>
        {typeof totalElements === 'number' && (
          <span className="ml-1">({totalElements} total)</span>
        )}
      </p>
      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={page <= 0}
          onClick={() => onPageChange(page - 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          <ChevronLeft className="w-4 h-4" />
          Previous
        </button>
        <button
          type="button"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium border border-gray-300 rounded-lg bg-white text-gray-700 hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition"
        >
          Next
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
