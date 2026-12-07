import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, MapPin, Calendar, Package, Bookmark, Trash2, Filter } from 'lucide-react';
import api, { fileUrl, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { CATEGORIES, CATEGORY_LABELS, FOUND_STATUS_STYLES, formatDate, formatStatus } from '../../constants';

const STORAGE_KEY = 'ulfs_search_filters';

const loadSavedFilters = (urlQ) => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return {
      q: urlQ !== null ? urlQ : parsed.q || '',
      categories: Array.isArray(parsed.categories) ? parsed.categories : [],
      location: parsed.location || '',
      from: parsed.from || '',
      to: parsed.to || '',
      sort: parsed.sort || 'foundAt,desc',
    };
  } catch {
    return { q: urlQ || '', categories: [], location: '', from: '', to: '', sort: 'foundAt,desc' };
  }
};

const SearchItems = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { isLoggedIn } = useAuth();

  const initialQ = searchParams.get('q');
  const [filters, setFilters] = useState(() => loadSavedFilters(initialQ));
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, last: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [savedSearches, setSavedSearches] = useState([]);
  const [saveName, setSaveName] = useState('');
  const [saveMsg, setSaveMsg] = useState('');

  const fetchResults = useCallback(async (f, pageNum) => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (f.q.trim()) params.append('q', f.q.trim());
      f.categories.forEach((c) => params.append('category', c));
      if (f.location.trim()) params.append('location', f.location.trim());
      if (f.from) params.append('from', f.from);
      if (f.to) params.append('to', f.to);
      params.append('sort', f.sort);
      params.append('page', String(pageNum));
      params.append('size', '12');

      const res = await api.get(`/found-items/search?${params.toString()}`);
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to search found items'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(filters));
    } catch {
      // ignore storage quota errors
    }
  }, [filters]);

  useEffect(() => {
    fetchResults(filters, page);
  }, [fetchResults, filters, page]);

  const loadSavedSearches = useCallback(async () => {
    if (!isLoggedIn) return;
    try {
      const res = await api.get('/saved-searches/found-items');
      setSavedSearches(Array.isArray(res.data) ? res.data : []);
    } catch {
      // ignore
    }
  }, [isLoggedIn]);

  useEffect(() => {
    loadSavedSearches();
  }, [loadSavedSearches]);

  const toggleCategory = (cat) => {
    setPage(0);
    setFilters((prev) => ({
      ...prev,
      categories: prev.categories.includes(cat)
        ? prev.categories.filter((c) => c !== cat)
        : [...prev.categories, cat],
    }));
  };

  const resetFilters = () => {
    setPage(0);
    setFilters({ q: '', categories: [], location: '', from: '', to: '', sort: 'foundAt,desc' });
  };

  const handleSaveSearch = async (e) => {
    e.preventDefault();
    if (!saveName.trim() || saveName.trim().length < 3) return;
    setSaveMsg('');
    try {
      await api.post('/saved-searches/found-items', {
        name: saveName.trim(),
        category: filters.categories.length > 0 ? filters.categories.join(',') : null,
        keyword: filters.q.trim() || null,
        location: filters.location.trim() || null,
        dateFrom: filters.from || null,
        dateTo: filters.to || null,
      });
      setSaveName('');
      setSaveMsg('Search saved! You will be notified when matching items are found.');
      loadSavedSearches();
    } catch (err) {
      setSaveMsg(getErrorMessage(err, 'Could not save search'));
    }
  };

  const applySavedSearch = (s) => {
    setPage(0);
    setFilters({
      q: s.keyword || '',
      categories: s.category ? s.category.split(',').filter(Boolean) : [],
      location: s.location || '',
      from: s.dateFrom || '',
      to: s.dateTo || '',
      sort: 'foundAt,desc',
    });
  };

  const deleteSavedSearch = async (id) => {
    try {
      await api.delete(`/saved-searches/${id}`);
      setSavedSearches((prev) => prev.filter((s) => s.id !== id));
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="container mx-auto px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-primary">Search Found Items</h1>
          <p className="text-gray-600">Browse and filter items found across OUSL campuses.</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
          {/* Filters Sidebar */}
          <aside className="lg:col-span-1 space-y-5">
            <div className="bg-white rounded-xl shadow-sm p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-bold text-gray-800 flex items-center gap-2">
                  <Filter className="w-4 h-4 text-primary" />
                  Filters
                </h2>
                <button
                  type="button"
                  onClick={resetFilters}
                  className="text-xs text-primary hover:underline font-medium"
                >
                  Clear All
                </button>
              </div>

              <div>
                <label htmlFor="search-q" className="block text-sm font-medium text-gray-700 mb-1">
                  Keywords
                </label>
                <div className="relative">
                  <Search className="w-4 h-4 text-gray-400 absolute left-3 top-3" />
                  <input
                    id="search-q"
                    type="text"
                    value={filters.q}
                    onChange={(e) => {
                      setPage(0);
                      setFilters((p) => ({ ...p, q: e.target.value }));
                    }}
                    placeholder="Laptop, wallet, ID..."
                    className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <span className="block text-sm font-medium text-gray-700 mb-2">Categories</span>
                <div className="space-y-1.5">
                  {CATEGORIES.map((cat) => (
                    <label key={cat.value} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={filters.categories.includes(cat.value)}
                        onChange={() => toggleCategory(cat.value)}
                        className="accent-primary"
                      />
                      <span>{cat.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="search-loc" className="block text-sm font-medium text-gray-700 mb-1">
                  Campus Building / Location
                </label>
                <input
                  id="search-loc"
                  type="text"
                  value={filters.location}
                  onChange={(e) => {
                    setPage(0);
                    setFilters((p) => ({ ...p, location: e.target.value }));
                  }}
                  placeholder="e.g., Library, Cafeteria"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label htmlFor="search-from" className="block text-xs font-medium text-gray-700 mb-1">
                    From Date
                  </label>
                  <input
                    id="search-from"
                    type="date"
                    value={filters.from}
                    onChange={(e) => {
                      setPage(0);
                      setFilters((p) => ({ ...p, from: e.target.value }));
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
                <div>
                  <label htmlFor="search-to" className="block text-xs font-medium text-gray-700 mb-1">
                    To Date
                  </label>
                  <input
                    id="search-to"
                    type="date"
                    value={filters.to}
                    onChange={(e) => {
                      setPage(0);
                      setFilters((p) => ({ ...p, to: e.target.value }));
                    }}
                    className="w-full px-2 py-1.5 border border-gray-300 rounded-lg text-xs"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="search-sort" className="block text-sm font-medium text-gray-700 mb-1">
                  Sort By
                </label>
                <select
                  id="search-sort"
                  value={filters.sort}
                  onChange={(e) => {
                    setPage(0);
                    setFilters((p) => ({ ...p, sort: e.target.value }));
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm bg-white"
                >
                  <option value="foundAt,desc">Newest Found First</option>
                  <option value="foundAt,asc">Oldest Found First</option>
                  <option value="foundLocation,asc">Location (A–Z)</option>
                  <option value="relevance">Relevance</option>
                </select>
              </div>
            </div>

            {/* Saved Searches */}
            {isLoggedIn && (
              <div className="bg-white rounded-xl shadow-sm p-5 space-y-3">
                <h2 className="font-bold text-gray-800 flex items-center gap-2 text-sm">
                  <Bookmark className="w-4 h-4 text-primary" />
                  Saved Searches &amp; Alerts
                </h2>

                <form onSubmit={handleSaveSearch} className="flex gap-2">
                  <input
                    type="text"
                    value={saveName}
                    onChange={(e) => setSaveName(e.target.value)}
                    placeholder="Name this alert (3+ chars)"
                    minLength={3}
                    className="flex-1 px-2.5 py-1.5 border border-gray-300 rounded-lg text-xs"
                    required
                  />
                  <button
                    type="submit"
                    className="bg-primary text-white px-3 py-1.5 rounded-lg text-xs font-semibold hover:bg-blue-900"
                  >
                    Save
                  </button>
                </form>

                {saveMsg && <p className="text-xs text-green-700">{saveMsg}</p>}

                {savedSearches.length > 0 && (
                  <ul className="space-y-2 pt-1">
                    {savedSearches.map((s) => (
                      <li
                        key={s.id}
                        className="flex items-center justify-between text-xs bg-gray-50 px-2.5 py-2 rounded-lg"
                      >
                        <button
                          type="button"
                          onClick={() => applySavedSearch(s)}
                          className="text-left text-primary font-medium hover:underline truncate mr-2"
                        >
                          {s.name}
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteSavedSearch(s.id)}
                          aria-label="Delete saved search"
                          className="text-gray-400 hover:text-red-500"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </aside>

          {/* Results */}
          <main className="lg:col-span-3">
            {error && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                {error}
              </div>
            )}

            <div className="flex items-center justify-between mb-4 text-sm text-gray-600">
              <span>
                Showing <strong>{data.content.length}</strong> of <strong>{data.totalElements}</strong> items
              </span>
            </div>

            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <div key={n} className="bg-white rounded-xl shadow-sm h-64 animate-pulse" />
                ))}
              </div>
            ) : data.content.length === 0 ? (
              <div className="bg-white rounded-xl shadow-sm p-12 text-center">
                <Package className="w-12 h-12 text-gray-400 mx-auto mb-3" />
                <h3 className="text-lg font-semibold text-gray-800 mb-1">No matching found items</h3>
                <p className="text-sm text-gray-500 mb-5">
                  Try broadening your search filters, or submit a lost item report so we can notify you automatically.
                </p>
                <button
                  onClick={() => navigate('/report-lost')}
                  className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold hover:bg-blue-900"
                >
                  Report a Lost Item
                </button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                  {data.content.map((item) => {
                    const img = item.photoUrls?.[0] ? fileUrl(item.photoUrls[0]) : null;
                    return (
                      <div
                        key={item.id}
                        onClick={() => navigate(`/found-items/${item.id}`)}
                        className="bg-white rounded-xl shadow-sm hover:shadow-md transition cursor-pointer overflow-hidden border border-gray-100 flex flex-col"
                      >
                        <div className="h-44 bg-gray-100 flex items-center justify-center overflow-hidden relative">
                          {img ? (
                            <img src={img} alt={item.description} className="w-full h-full object-cover" />
                          ) : (
                            <Package className="w-12 h-12 text-gray-400" />
                          )}
                          <span
                            className={`absolute top-2 right-2 text-xs px-2 py-0.5 rounded-full font-semibold ${
                              FOUND_STATUS_STYLES[item.status] || 'bg-gray-100 text-gray-700'
                            }`}
                          >
                            {formatStatus(item.status)}
                          </span>
                        </div>
                        <div className="p-4 flex-1 flex flex-col">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="text-xs font-semibold text-primary uppercase">
                              {CATEGORY_LABELS[item.category] || item.category}
                            </span>
                            <span className="text-xs font-mono text-gray-400">{item.trackingNumber}</span>
                          </div>
                          <p className="text-sm text-gray-800 font-medium line-clamp-2 mb-3">
                            {item.description}
                          </p>
                          <div className="mt-auto space-y-1 text-xs text-gray-500">
                            <div className="flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 shrink-0" />
                              <span className="truncate">{item.foundLocation}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5 shrink-0" />
                              <span>Found {formatDate(item.foundAt)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination */}
                {data.totalPages > 1 && (
                  <div className="flex items-center justify-center gap-3 mt-8">
                    <button
                      disabled={page === 0}
                      onClick={() => setPage((p) => Math.max(0, p - 1))}
                      className="px-4 py-2 border rounded-lg bg-white text-sm font-medium disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-sm text-gray-600">
                      Page {page + 1} of {data.totalPages}
                    </span>
                    <button
                      disabled={data.last}
                      onClick={() => setPage((p) => p + 1)}
                      className="px-4 py-2 border rounded-lg bg-white text-sm font-medium disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
};

export default SearchItems;
