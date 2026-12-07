import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Upload, X, ShieldCheck, ArrowLeft } from 'lucide-react';
import api, { fileUrl, getErrorMessage } from '../../services/api';
import { CATEGORY_LABELS } from '../../constants';

const ClaimItem = () => {
  const { foundItemId } = useParams();
  const navigate = useNavigate();

  const [foundItem, setFoundItem] = useState(null);
  const [myLostReports, setMyLostReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    lostReportId: '',
    ownershipDescription: '',
    proofDetails: '',
    contactPhone: '',
    alternativeContact: '',
  });
  const [files, setFiles] = useState([]);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.get(`/found-items/${foundItemId}`),
      api.get('/lost-items/my', { params: { page: 0, size: 50 } }).catch(() => ({ data: { content: [] } })),
    ])
      .then(([foundRes, lostRes]) => {
        if (!active) return;
        setFoundItem(foundRes.data);
        const activeLost = (lostRes.data?.content || []).filter((r) => r.status !== 'ARCHIVED');
        setMyLostReports(activeLost);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Unable to load found item'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [foundItemId]);

  const handleFileChange = (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    setError('');

    if (files.length + picked.length > 3) {
      setError('Maximum 3 proof files allowed');
      return;
    }
    for (const f of picked) {
      if (f.size > 5 * 1024 * 1024) {
        setError('Each proof file must be under 5MB');
        return;
      }
    }
    setFiles((prev) => [...prev, ...picked]);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.ownershipDescription.trim().length < 20) {
      setError('Ownership description must be at least 20 characters.');
      return;
    }

    setSubmitting(true);
    const fd = new FormData();
    fd.append('foundItemId', foundItemId);
    if (form.lostReportId) fd.append('lostReportId', form.lostReportId);
    fd.append('ownershipDescription', form.ownershipDescription.trim());
    if (form.proofDetails.trim()) fd.append('proofDetails', form.proofDetails.trim());
    if (form.contactPhone.trim()) fd.append('contactPhone', form.contactPhone.trim());
    if (form.alternativeContact.trim()) fd.append('alternativeContact', form.alternativeContact.trim());
    files.forEach((f) => fd.append('photos', f));

    try {
      await api.post('/claims', fd);
      navigate('/my-items?tab=claims');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit claim'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-50 p-10 text-center text-gray-600">Loading claim form...</div>;
  }

  if (!foundItem) {
    return (
      <div className="min-h-screen bg-gray-50 p-10 text-center">
        <p className="text-red-600 mb-4">{error || 'Item not found'}</p>
        <Link to="/search" className="text-primary font-semibold hover:underline">Back to Search</Link>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <Link
          to={`/found-items/${foundItemId}`}
          className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Item Details
        </Link>

        {/* Item Summary */}
        <div className="bg-white rounded-xl shadow-sm p-4 flex items-center gap-4 border border-gray-100">
          {foundItem.photoUrls?.[0] && (
            <img
              src={fileUrl(foundItem.photoUrls[0])}
              alt={foundItem.description}
              className="w-20 h-20 object-cover rounded-lg shrink-0"
            />
          )}
          <div>
            <p className="text-xs font-mono text-gray-500">{foundItem.trackingNumber}</p>
            <p className="font-semibold text-gray-900">
              {CATEGORY_LABELS[foundItem.category] || foundItem.category}
            </p>
            <p className="text-sm text-gray-600 line-clamp-2">{foundItem.description}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-xl shadow-md p-6 space-y-5">
          <div className="flex items-center gap-2 text-primary">
            <ShieldCheck className="w-6 h-6" />
            <h1 className="text-2xl font-bold">Prove Item Ownership</h1>
          </div>
          <p className="text-sm text-gray-600">
            Provide specific details only the true owner would know. An administrator will review your claim before release.
          </p>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded text-sm">
              {error}
            </div>
          )}

          {myLostReports.length > 0 && (
            <div>
              <label htmlFor="claim-lost-link" className="block text-sm font-semibold text-gray-700 mb-1">
                Link to Your Lost Item Report (Optional)
              </label>
              <select
                id="claim-lost-link"
                value={form.lostReportId}
                onChange={(e) => setForm((p) => ({ ...p, lostReportId: e.target.value }))}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-sm"
              >
                <option value="">-- Do not link a lost report --</option>
                {myLostReports.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.trackingNumber} — {r.description.slice(0, 60)}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label htmlFor="claim-desc" className="block text-sm font-semibold text-gray-700 mb-1">
              Unique Features &amp; Ownership Description * (min 20 characters)
            </label>
            <textarea
              id="claim-desc"
              rows={4}
              value={form.ownershipDescription}
              onChange={(e) => setForm((p) => ({ ...p, ownershipDescription: e.target.value }))}
              placeholder="Describe unique markings, contents inside, scratches, stickers, wallpaper, etc."
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              required
              minLength={20}
            />
            <p className="text-xs text-gray-500 mt-1">{form.ownershipDescription.trim().length} / 20 characters</p>
          </div>

          <div>
            <label htmlFor="claim-proof" className="block text-sm font-semibold text-gray-700 mb-1">
              Serial Number / Receipt / Warranty Info (Optional)
            </label>
            <textarea
              id="claim-proof"
              rows={2}
              value={form.proofDetails}
              onChange={(e) => setForm((p) => ({ ...p, proofDetails: e.target.value }))}
              placeholder="Serial/IMEI number, purchase store/date, warranty card info..."
              className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="claim-phone" className="block text-sm font-semibold text-gray-700 mb-1">
                Contact Phone
              </label>
              <input
                id="claim-phone"
                type="tel"
                value={form.contactPhone}
                onChange={(e) => setForm((p) => ({ ...p, contactPhone: e.target.value }))}
                placeholder="+94 7X XXX XXXX"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
              />
            </div>
            <div>
              <label htmlFor="claim-alt" className="block text-sm font-semibold text-gray-700 mb-1">
                Alternative Contact (Optional)
              </label>
              <input
                id="claim-alt"
                type="text"
                value={form.alternativeContact}
                onChange={(e) => setForm((p) => ({ ...p, alternativeContact: e.target.value }))}
                placeholder="WhatsApp / Secondary email"
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1">
              Supporting Proof Files (0–3 images or PDFs, max 5MB each)
            </label>
            {files.length < 3 && (
              <div className="border-2 border-dashed border-gray-300 rounded-lg p-5 text-center">
                <input
                  id="claim-files"
                  type="file"
                  accept="image/*,application/pdf"
                  multiple
                  onChange={handleFileChange}
                  className="hidden"
                />
                <label htmlFor="claim-files" className="cursor-pointer block">
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-1" />
                  <p className="text-xs text-gray-600">Upload purchase receipts, warranty cards, or photos ({files.length}/3)</p>
                </label>
              </div>
            )}
            {files.length > 0 && (
              <ul className="mt-3 space-y-2">
                {files.map((f, i) => (
                  <li key={i} className="flex items-center justify-between bg-gray-50 px-3 py-2 rounded text-xs">
                    <span className="truncate mr-2">{f.name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-red-500 hover:text-red-700"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition disabled:opacity-50"
          >
            {submitting ? 'Submitting Claim...' : 'Submit Ownership Claim'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default ClaimItem;
