import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { MapPin, Calendar, Clock, Phone, Package, ShieldCheck, ArrowLeft, Sparkles } from 'lucide-react';
import api, { fileUrl, getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import {
  CATEGORY_LABELS,
  CONTACT_METHODS,
  FOUND_STATUS_STYLES,
  formatDateTime,
  formatStatus,
} from '../../constants';

const FoundItemDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isLoggedIn, isAdmin } = useAuth();

  const [item, setItem] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Location update form (for owner/admin)
  const [locForm, setLocForm] = useState({
    possessionStatus: 'SELF',
    holdingLocationDetails: '',
    availabilityTimes: '',
    preferredContactMethod: 'EMAIL',
  });
  const [locSaving, setLocSaving] = useState(false);
  const [locMsg, setLocMsg] = useState('');
  const [locErr, setLocErr] = useState('');

  // Potential lost matches (for owner/admin)
  const [matches, setMatches] = useState([]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .get(`/found-items/${id}`)
      .then((res) => {
        if (!active) return;
        setItem(res.data);
        setLocForm({
          possessionStatus: res.data.possessionStatus || 'SELF',
          holdingLocationDetails: res.data.holdingLocationDetails || '',
          availabilityTimes: res.data.availabilityTimes || '',
          preferredContactMethod: res.data.preferredContactMethod || 'EMAIL',
        });
        if (res.data.owner || isAdmin) {
          api
            .get(`/matches/found/${id}`)
            .then((mRes) => {
              if (active) setMatches(Array.isArray(mRes.data) ? mRes.data : []);
            })
            .catch(() => {});
        }
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err, 'Found item not found'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [id, isAdmin]);

  const handleUpdateLocation = async (e) => {
    e.preventDefault();
    setLocMsg('');
    setLocErr('');
    setLocSaving(true);
    try {
      const res = await api.patch(`/found-items/${id}/location`, locForm);
      setItem(res.data);
      setLocMsg('Holding location updated successfully.');
    } catch (err) {
      setLocErr(getErrorMessage(err, 'Failed to update location'));
    } finally {
      setLocSaving(false);
    }
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-50 p-10 text-center text-gray-600">Loading item details...</div>;
  }

  if (error || !item) {
    return (
      <div className="min-h-screen bg-gray-50 p-10 text-center">
        <p className="text-red-600 mb-4">{error || 'Item not found'}</p>
        <Link to="/search" className="text-primary font-semibold hover:underline">
          &larr; Back to Search
        </Link>
      </div>
    );
  }

  const photos = (item.photoUrls || []).map(fileUrl).filter(Boolean);

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-4xl mx-auto space-y-6">
        <button
          onClick={() => navigate(-1)}
          className="inline-flex items-center gap-1.5 text-sm text-gray-600 hover:text-primary font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back
        </button>

        <div className="bg-white rounded-xl shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-2">
          {/* Gallery */}
          <div className="bg-gray-100 p-4 flex flex-col justify-between">
            <div className="h-72 sm:h-80 rounded-lg overflow-hidden bg-white flex items-center justify-center">
              {photos.length > 0 ? (
                <img
                  src={photos[selectedPhoto] || photos[0]}
                  alt={item.description}
                  className="w-full h-full object-contain"
                />
              ) : (
                <Package className="w-16 h-16 text-gray-300" />
              )}
            </div>
            {photos.length > 1 && (
              <div className="flex gap-2 mt-3 justify-center">
                {photos.map((src, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSelectedPhoto(idx)}
                    className={`w-16 h-16 rounded-lg overflow-hidden border-2 ${
                      selectedPhoto === idx ? 'border-primary' : 'border-transparent'
                    }`}
                  >
                    <img src={src} alt={`Thumb ${idx + 1}`} className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Info */}
          <div className="p-6 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-primary">
                {CATEGORY_LABELS[item.category] || item.category}
              </span>
              <span
                className={`text-xs px-2.5 py-1 rounded-full font-semibold ${
                  FOUND_STATUS_STYLES[item.status] || 'bg-gray-100 text-gray-700'
                }`}
              >
                {formatStatus(item.status)}
              </span>
            </div>

            <p className="text-xs font-mono text-gray-400 mb-3">{item.trackingNumber}</p>
            <p className="text-gray-800 text-base leading-relaxed mb-5">{item.description}</p>

            <div className="space-y-2.5 text-sm text-gray-700 mb-6">
              <div className="flex items-start gap-2">
                <MapPin className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>
                  <strong>Found at:</strong> {item.foundLocation}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>
                  <strong>Date found:</strong> {formatDateTime(item.foundAt)}
                </span>
              </div>
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                <span>
                  <strong>Currently held:</strong>{' '}
                  {item.possessionStatus === 'OFFICE' ? 'Lost & Found / Security Office' : 'With Finder'} —{' '}
                  {item.holdingLocationDetails || 'Details provided upon claim approval'}
                </span>
              </div>
              {item.availabilityTimes && (
                <div className="flex items-start gap-2">
                  <Clock className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span>
                    <strong>Availability:</strong> {item.availabilityTimes}
                  </span>
                </div>
              )}
              {item.preferredContactMethod && (
                <div className="flex items-start gap-2">
                  <Phone className="w-4 h-4 text-primary mt-0.5 shrink-0" />
                  <span>
                    <strong>Preferred contact:</strong> {item.preferredContactMethod}
                  </span>
                </div>
              )}
              {item.serialNumberOrMarkings && (
                <div className="text-xs bg-amber-50 border border-amber-200 text-amber-900 rounded p-2">
                  <strong>Private Markings (Finder/Admin only):</strong> {item.serialNumberOrMarkings}
                </div>
              )}
              {item.adminNote && (
                <div className="text-xs bg-blue-50 border border-blue-200 text-blue-900 rounded p-2">
                  <strong>Admin Note:</strong> {item.adminNote}
                </div>
              )}
            </div>

            <div className="mt-auto pt-4 border-t border-gray-100">
              {item.myClaimId ? (
                <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg p-3 text-sm flex items-center justify-between gap-2">
                  <span>You have already submitted a claim for this item.</span>
                  <Link to="/my-items?tab=claims" className="font-semibold text-primary hover:underline shrink-0">
                    View Claim &rarr;
                  </Link>
                </div>
              ) : item.canClaim ? (
                <button
                  onClick={() =>
                    isLoggedIn
                      ? navigate(`/claim/${item.id}`)
                      : navigate('/login', { state: { from: `/claim/${item.id}` } })
                  }
                  className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition"
                >
                  Claim This Item
                </button>
              ) : item.owner ? (
                <p className="text-xs text-gray-500 text-center">You reported this found item.</p>
              ) : (
                <p className="text-xs text-gray-500 text-center">
                  This item is currently {formatStatus(item.status).toLowerCase()} and cannot be claimed.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Owner / Admin Location Update */}
        {(item.owner || isAdmin) && (
          <form onSubmit={handleUpdateLocation} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Manage Found Item Location</h2>
            {locErr && (
              <div className="bg-red-100 border border-red-400 text-red-700 px-3 py-2 rounded text-sm">
                {locErr}
              </div>
            )}
            {locMsg && (
              <div className="bg-green-100 border border-green-400 text-green-700 px-3 py-2 rounded text-sm">
                {locMsg}
              </div>
            )}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Holding Status</label>
                <select
                  value={locForm.possessionStatus}
                  onChange={(e) => setLocForm((p) => ({ ...p, possessionStatus: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
                >
                  <option value="SELF">I have the item</option>
                  <option value="OFFICE">Handed to Lost &amp; Found Office</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Preferred Contact</label>
                <select
                  value={locForm.preferredContactMethod}
                  onChange={(e) => setLocForm((p) => ({ ...p, preferredContactMethod: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-white text-sm"
                >
                  {CONTACT_METHODS.map((m) => (
                    <option key={m.value} value={m.value}>{m.label}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Location Details</label>
                <input
                  type="text"
                  value={locForm.holdingLocationDetails}
                  onChange={(e) => setLocForm((p) => ({ ...p, holdingLocationDetails: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Availability Times</label>
                <input
                  type="text"
                  value={locForm.availabilityTimes}
                  onChange={(e) => setLocForm((p) => ({ ...p, availabilityTimes: e.target.value }))}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={locSaving}
              className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-semibold hover:bg-blue-900 disabled:opacity-50"
            >
              {locSaving ? 'Updating...' : 'Update Location'}
            </button>
          </form>
        )}

        {/* Potential Matching Lost Reports (for Finder / Admin) */}
        {(item.owner || isAdmin) && matches.length > 0 && (
          <div className="bg-white rounded-xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-800 flex items-center gap-2 mb-4">
              <Sparkles className="w-5 h-5 text-amber-500" />
              Potential Matching Lost Reports ({matches.length})
            </h2>
            <div className="space-y-3">
              {matches.map((m) => (
                <div key={m.matchId} className="border rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-xs text-gray-500">{m.item.trackingNumber}</span>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                        {m.score}% Match ({m.likelihood})
                      </span>
                    </div>
                    <p className="text-sm text-gray-800">{m.item.description}</p>
                    <p className="text-xs text-gray-500 mt-1">
                      Lost near: {m.item.location} &bull; {formatDateTime(m.item.dateTime)}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FoundItemDetail;
