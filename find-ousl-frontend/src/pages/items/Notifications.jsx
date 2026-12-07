import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../constants';

const Notifications = () => {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ content: [], totalElements: 0, totalPages: 0, last: true });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async (pageNum) => {
    setLoading(true);
    setError('');
    try {
      const res = await api.get('/notifications', { params: { page: pageNum, size: 20 } });
      setData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load notifications'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [load, page]);

  const handleOpen = async (n) => {
    if (!n.read) {
      try {
        await api.patch(`/notifications/${n.id}/read`);
        setData((prev) => ({
          ...prev,
          content: prev.content.map((item) => (item.id === n.id ? { ...item, read: true } : item)),
        }));
      } catch {
        // ignore
      }
    }
    if (n.link) {
      navigate(n.link);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.patch('/notifications/read-all');
      setData((prev) => ({
        ...prev,
        content: prev.content.map((item) => ({ ...item, read: true })),
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark all as read'));
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <h1 className="text-3xl font-bold text-primary flex items-center gap-2">
            <Bell className="w-7 h-7" />
            Notifications
          </h1>
          {data.content.some((n) => !n.read) && (
            <button
              onClick={handleMarkAllRead}
              className="flex items-center gap-1.5 text-sm bg-white border border-gray-300 px-3 py-2 rounded-lg hover:bg-gray-50 font-medium"
            >
              <CheckCheck className="w-4 h-4 text-primary" />
              Mark All Read
            </button>
          )}
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white rounded-xl p-10 text-center text-gray-500">Loading notifications...</div>
        ) : data.content.length === 0 ? (
          <div className="bg-white rounded-xl shadow-sm p-12 text-center text-gray-500">
            <Bell className="w-10 h-10 text-gray-300 mx-auto mb-2" />
            <p>You have no notifications yet.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {data.content.map((n) => (
              <div
                key={n.id}
                onClick={() => handleOpen(n)}
                className={`rounded-xl p-4 border cursor-pointer transition ${
                  n.read
                    ? 'bg-white border-gray-200 hover:bg-gray-50'
                    : 'bg-blue-50 border-blue-200 hover:bg-blue-100/70'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      {!n.read && <span className="w-2 h-2 rounded-full bg-secondary inline-block" />}
                      <span className="text-xs font-semibold uppercase text-primary">{n.type}</span>
                      <span className="text-xs text-gray-400">{formatDateTime(n.createdAt)}</span>
                    </div>
                    <h3 className="font-semibold text-gray-900">{n.title}</h3>
                    <p className="text-sm text-gray-700 mt-0.5">{n.message}</p>
                  </div>
                </div>
              </div>
            ))}

            {data.totalPages > 1 && (
              <div className="flex justify-center gap-3 pt-4">
                <button
                  disabled={page === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  className="px-4 py-2 border rounded-lg bg-white text-sm disabled:opacity-40"
                >
                  Previous
                </button>
                <span className="py-2 text-sm text-gray-600">
                  Page {page + 1} of {data.totalPages}
                </span>
                <button
                  disabled={data.last}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 border rounded-lg bg-white text-sm disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default Notifications;
