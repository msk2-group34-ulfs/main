import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Sparkles, Edit3, Trash2, Calendar, Package, X, ExternalLink } from 'lucide-react';
import api, { fileUrl, getErrorMessage } from '../../services/api';
import {
  CATEGORY_LABELS,
  CLAIM_STATUS_STYLES,
  FOUND_STATUS_STYLES,
  LOST_STATUS_STYLES,
  formatDate,
  formatDateTime,
  formatStatus,
} from '../../constants';

const MyItems = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'lost';

  const setTab = (tab) => setSearchParams({ tab });

  // Lost reports state
  const [lostPage, setLostPage] = useState(0);
  const [lostData, setLostData] = useState({ content: [], totalPages: 0, last: true });
  const [lostLoading, setLostLoading] = useState(false);

  // Expanded matches per lost report
  const [openMatchId, setOpenMatchId] = useState(null);
  const [matchesByLost, setMatchesByLost] = useState({});
  const [matchLoadingId, setMatchLoadingId] = useState(null);

  // Edit modal for lost report
  const [editReport, setEditReport] = useState(null);
  const [editForm, setEditForm] = useState({
    description: '',
    lostLocation: '',
    serialNumberOrMarkings: '',
    distinguishingFeatures: '',
    estimatedValue: '',
    rewardAmount: '',
  });
  const [editPhotos, setEditPhotos] = useState([]);
  const [editSaving, setEditSaving] = useState(false);

  // Found reports state
  const [foundPage, setFoundPage] = useState(0);
  const [foundData, setFoundData] = useState({ content: [], totalPages: 0, last: true });
  const [foundLoading, setFoundLoading] = useState(false);

  // Claims state
  const [claims, setClaims] = useState([]);
  const [claimsLoading, setClaimsLoading] = useState(false);
  const [pickupInputs, setPickupInputs] = useState({});
  const [infoInputs, setInfoInputs] = useState({});
  const [infoFiles, setInfoFiles] = useState({});

  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const loadLost = useCallback(async (pageNum) => {
    setLostLoading(true);
    setError('');
    try {
      const res = await api.get('/lost-items/my', { params: { page: pageNum, size: 10 } });
      setLostData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load lost item reports'));
    } finally {
      setLostLoading(false);
    }
  }, []);

  const loadFound = useCallback(async (pageNum) => {
    setFoundLoading(true);
    setError('');
    try {
      const res = await api.get('/found-items/my', { params: { page: pageNum, size: 10 } });
      setFoundData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load found item reports'));
    } finally {
      setFoundLoading(false);
    }
  }, []);

  const loadClaims = useCallback(async () => {
    setClaimsLoading(true);
    setError('');
    try {
      const res = await api.get('/claims/my');
      setClaims(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load claims'));
    } finally {
      setClaimsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'lost') loadLost(lostPage);
    else if (activeTab === 'found') loadFound(foundPage);
    else if (activeTab === 'claims') loadClaims();
  }, [activeTab, lostPage, foundPage, loadLost, loadFound, loadClaims]);

  const toggleMatches = async (lostId) => {
    if (openMatchId === lostId) {
      setOpenMatchId(null);
      return;
    }
    setOpenMatchId(lostId);
    setMatchLoadingId(lostId);
    try {
      const res = await api.get(`/matches/lost/${lostId}`);
      setMatchesByLost((prev) => ({ ...prev, [lostId]: Array.isArray(res.data) ? res.data : [] }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load match suggestions'));
    } finally {
      setMatchLoadingId(null);
    }
  };

  const handleDismissMatch = async (lostId, matchId) => {
    try {
      await api.patch(`/matches/${matchId}/dismiss`);
      setMatchesByLost((prev) => ({
        ...prev,
        [lostId]: (prev[lostId] || []).filter((m) => m.matchId !== matchId),
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to dismiss match'));
    }
  };

  const handleRateMatch = async (lostId, matchId, rating) => {
    try {
      await api.patch(`/matches/${matchId}/rate`, { rating });
      setMatchesByLost((prev) => ({
        ...prev,
        [lostId]: (prev[lostId] || []).map((m) =>
          m.matchId === matchId ? { ...m, userRating: rating } : m
        ),
      }));
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to rate match'));
    }
  };

  const openEditModal = async (report) => {
    setError('');
    try {
      const res = await api.get(`/lost-items/${report.id}`);
      const d = res.data;
      setEditReport(d);
      setEditForm({
        description: d.description || '',
        lostLocation: d.lostLocation || '',
        serialNumberOrMarkings: d.serialNumberOrMarkings || '',
        distinguishingFeatures: d.distinguishingFeatures || '',
        estimatedValue: d.estimatedValue ?? '',
        rewardAmount: d.rewardAmount ?? '',
      });
      setEditPhotos([]);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load report details'));
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editReport) return;
    setEditSaving(true);
    setError('');
    const fd = new FormData();
    fd.append('description', editForm.description);
    fd.append('lostLocation', editForm.lostLocation);
    fd.append('serialNumberOrMarkings', editForm.serialNumberOrMarkings);
    fd.append('distinguishingFeatures', editForm.distinguishingFeatures);
    if (editForm.estimatedValue !== '') fd.append('estimatedValue', editForm.estimatedValue);
    if (editForm.rewardAmount !== '') fd.append('rewardAmount', editForm.rewardAmount);
    editPhotos.forEach((f) => fd.append('photos', f));

    try {
      await api.patch(`/lost-items/${editReport.id}/details`, fd);
      setEditReport(null);
      setNotice('Lost item report updated successfully.');
      loadLost(lostPage);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update report'));
    } finally {
      setEditSaving(false);
    }
  };

  const handleCancelLost = async (id) => {
    if (!window.confirm('Archive this lost item report?')) return;
    try {
      await api.patch(`/lost-items/my/${id}/cancel`);
      setNotice('Lost item report archived.');
      loadLost(lostPage);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to archive report'));
    }
  };

  const handleSchedulePickup = async (claimId) => {
    const val = pickupInputs[claimId];
    if (!val) return;
    setError('');
    try {
      await api.patch(`/claims/${claimId}/pickup`, { pickupTime: val });
      setNotice('Pickup appointment scheduled successfully!');
      loadClaims();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to schedule pickup'));
    }
  };

  const handleSubmitAdditionalInfo = async (claimId) => {
    const text = (infoInputs[claimId] || '').trim();
    if (!text) return;
    setError('');
    const fd = new FormData();
    fd.append('additionalInfo', text);
    (infoFiles[claimId] || []).forEach((f) => fd.append('photos', f));
    try {
      await api.patch(`/claims/${claimId}/info`, fd);
      setNotice('Additional information submitted for review.');
      loadClaims();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to submit additional info'));
    }
  };

  const handleCancelClaim = async (claimId) => {
    if (!window.confirm('Cancel this ownership claim?')) return;
    try {
      await api.patch(`/claims/${claimId}/cancel`);
      setNotice('Claim cancelled.');
      loadClaims();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to cancel claim'));
    }
  };

  const tabBtnClass = (tab) =>
    `px-4 py-2.5 text-sm font-semibold border-b-2 transition ${
      activeTab === tab
        ? 'border-primary text-primary'
        : 'border-transparent text-gray-500 hover:text-gray-800'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold text-primary mb-2">My Items &amp; Claims</h1>
        <p className="text-gray-600 mb-6">Track your lost reports, found reports, potential matches, and pickup appointments.</p>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4 text-sm flex justify-between">
            <span>{notice}</span>
            <button onClick={() => setNotice('')} aria-label="Close"><X className="w-4 h-4" /></button>
          </div>
        )}

        {/* Tabs */}
        <div className="flex border-b border-gray-200 mb-6 gap-2 overflow-x-auto">
          <button onClick={() => setTab('lost')} className={tabBtnClass('lost')}>My Lost Reports</button>
          <button onClick={() => setTab('found')} className={tabBtnClass('found')}>My Found Reports</button>
          <button onClick={() => setTab('claims')} className={tabBtnClass('claims')}>My Claims</button>
        </div>

        {/* TAB: LOST */}
        {activeTab === 'lost' && (
          <div className="space-y-4">
            {lostLoading ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">Loading lost reports...</div>
            ) : lostData.content.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">
                <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="mb-4">You haven&apos;t reported any lost items yet.</p>
                <Link to="/report-lost" className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold text-sm">
                  Report a Lost Item
                </Link>
              </div>
            ) : (
              lostData.content.map((item) => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex gap-4">
                      {item.photoUrls?.[0] && (
                        <img
                          src={fileUrl(item.photoUrls[0])}
                          alt={item.description}
                          className="w-20 h-20 object-cover rounded-lg border shrink-0"
                        />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2 mb-1">
                          <span className="font-mono text-xs text-gray-500">{item.trackingNumber}</span>
                          <span className="text-xs font-semibold text-primary">
                            {CATEGORY_LABELS[item.category] || item.category}
                          </span>
                          <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${LOST_STATUS_STYLES[item.status] || ''}`}>
                            {formatStatus(item.status)}
                          </span>
                        </div>
                        <p className="text-gray-800 font-medium text-sm mb-1">{item.description}</p>
                        <p className="text-xs text-gray-500">
                          Lost at {item.lostLocation} &bull; {formatDate(item.lostAt)} &bull; Reported{' '}
                          {item.daysSinceReported === 0 ? 'today' : `${item.daysSinceReported} day(s) ago`}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        onClick={() => toggleMatches(item.id)}
                        className="inline-flex items-center gap-1.5 text-xs bg-amber-50 text-amber-800 border border-amber-200 px-3 py-1.5 rounded-lg font-semibold hover:bg-amber-100"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Matches ({item.matchCount || 0})
                      </button>
                      {item.editable && (
                        <button
                          onClick={() => openEditModal(item)}
                          className="inline-flex items-center gap-1 text-xs bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg font-semibold hover:bg-blue-100"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                      )}
                      {item.status !== 'ARCHIVED' && item.status !== 'CLAIMED' && (
                        <button
                          onClick={() => handleCancelLost(item.id)}
                          className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-700 px-3 py-1.5 rounded-lg font-semibold hover:bg-red-100"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Cancel
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Expanded Match Suggestions */}
                  {openMatchId === item.id && (
                    <div className="mt-4 pt-4 border-t border-gray-100">
                      {matchLoadingId === item.id ? (
                        <p className="text-xs text-gray-500">Checking potential matches...</p>
                      ) : (matchesByLost[item.id] || []).length === 0 ? (
                        <p className="text-xs text-gray-500">No potential matches found yet.</p>
                      ) : (
                        <div className="space-y-3">
                          {(matchesByLost[item.id] || []).map((m) => (
                            <div key={m.matchId} className="bg-gray-50 rounded-lg p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                              <div className="flex items-center gap-3">
                                {m.item.photoUrls?.[0] && (
                                  <img
                                    src={fileUrl(m.item.photoUrls[0])}
                                    alt={m.item.description}
                                    className="w-14 h-14 object-cover rounded border"
                                  />
                                )}
                                <div>
                                  <div className="flex items-center gap-2 mb-0.5">
                                    <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                                      {m.score}% ({m.likelihood})
                                    </span>
                                    <span className="font-mono text-xs text-gray-500">{m.item.trackingNumber}</span>
                                  </div>
                                  <p className="text-sm text-gray-800 line-clamp-1">{m.item.description}</p>
                                  <p className="text-xs text-gray-500">Found at {m.item.location}</p>
                                </div>
                              </div>
                              <div className="flex flex-wrap items-center gap-2">
                                <Link
                                  to={`/found-items/${m.item.id}`}
                                  className="text-xs bg-primary text-white px-3 py-1.5 rounded-lg font-semibold hover:bg-blue-900"
                                >
                                  View / Claim
                                </Link>
                                <div className="flex items-center gap-1 text-xs">
                                  {['HIGH', 'MEDIUM', 'LOW'].map((r) => (
                                    <button
                                      key={r}
                                      onClick={() => handleRateMatch(item.id, m.matchId, r)}
                                      className={`px-2 py-1 rounded border ${
                                        m.userRating === r
                                          ? 'bg-primary text-white border-primary'
                                          : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-100'
                                      }`}
                                    >
                                      {r[0] + r.slice(1).toLowerCase()}
                                    </button>
                                  ))}
                                </div>
                                <button
                                  onClick={() => handleDismissMatch(item.id, m.matchId)}
                                  className="text-xs text-gray-500 hover:text-red-600 px-2 py-1"
                                >
                                  Dismiss
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))
            )}

            {lostData.totalPages > 1 && (
              <div className="flex justify-center gap-3 pt-2">
                <button disabled={lostPage === 0} onClick={() => setLostPage((p) => p - 1)} className="px-3 py-1.5 border rounded bg-white text-sm disabled:opacity-40">Prev</button>
                <span className="text-sm py-1.5">Page {lostPage + 1} of {lostData.totalPages}</span>
                <button disabled={lostData.last} onClick={() => setLostPage((p) => p + 1)} className="px-3 py-1.5 border rounded bg-white text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}

        {/* TAB: FOUND */}
        {activeTab === 'found' && (
          <div className="space-y-4">
            {foundLoading ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">Loading found reports...</div>
            ) : foundData.content.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">
                <Package className="w-10 h-10 text-gray-300 mx-auto mb-2" />
                <p className="mb-4">You haven&apos;t reported any found items yet.</p>
                <Link to="/report-found" className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold text-sm">
                  Report a Found Item
                </Link>
              </div>
            ) : (
              foundData.content.map((item) => (
                <div key={item.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex gap-4">
                    {item.photoUrls?.[0] && (
                      <img src={fileUrl(item.photoUrls[0])} alt={item.description} className="w-20 h-20 object-cover rounded-lg border shrink-0" />
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-mono text-xs text-gray-500">{item.trackingNumber}</span>
                        <span className="text-xs font-semibold text-primary">{CATEGORY_LABELS[item.category] || item.category}</span>
                        <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${FOUND_STATUS_STYLES[item.status] || ''}`}>
                          {formatStatus(item.status)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-gray-800">{item.description}</p>
                      <p className="text-xs text-gray-500 mt-1">
                        Found at {item.foundLocation} &bull; {formatDate(item.foundAt)} &bull; Active claims: {item.claimCount || 0}
                      </p>
                    </div>
                  </div>
                  <Link
                    to={`/found-items/${item.id}`}
                    className="inline-flex items-center gap-1.5 text-xs bg-primary text-white px-4 py-2 rounded-lg font-semibold hover:bg-blue-900 shrink-0"
                  >
                    Manage / Details <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                </div>
              ))
            )}

            {foundData.totalPages > 1 && (
              <div className="flex justify-center gap-3 pt-2">
                <button disabled={foundPage === 0} onClick={() => setFoundPage((p) => p - 1)} className="px-3 py-1.5 border rounded bg-white text-sm disabled:opacity-40">Prev</button>
                <span className="text-sm py-1.5">Page {foundPage + 1} of {foundData.totalPages}</span>
                <button disabled={foundData.last} onClick={() => setFoundPage((p) => p + 1)} className="px-3 py-1.5 border rounded bg-white text-sm disabled:opacity-40">Next</button>
              </div>
            )}
          </div>
        )}

        {/* TAB: CLAIMS */}
        {activeTab === 'claims' && (
          <div className="space-y-4">
            {claimsLoading ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">Loading claims...</div>
            ) : claims.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">
                <p className="mb-4">You haven&apos;t submitted any item claims yet.</p>
                <Link to="/search" className="bg-primary text-white px-5 py-2.5 rounded-lg font-semibold text-sm">
                  Search Found Items
                </Link>
              </div>
            ) : (
              claims.map((c) => (
                <div key={c.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">Claim #{c.id}</span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${CLAIM_STATUS_STYLES[c.status] || ''}`}>
                          {formatStatus(c.status)}
                        </span>
                        {c.highValue && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">
                            High-Value Verification
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-800">
                        Item:{' '}
                        <Link to={`/found-items/${c.foundItem.id}`} className="text-primary font-semibold hover:underline">
                          {c.foundItem.trackingNumber}
                        </Link>{' '}
                        — {c.foundItem.description}
                      </p>
                      <p className="text-xs text-gray-500 mt-1">Submitted {formatDateTime(c.createdAt)}</p>
                    </div>
                    {(c.status === 'PENDING' || c.status === 'MORE_INFO_REQUESTED') && (
                      <button
                        onClick={() => handleCancelClaim(c.id)}
                        className="text-xs text-red-600 border border-red-200 px-3 py-1.5 rounded-lg hover:bg-red-50 font-semibold shrink-0"
                      >
                        Cancel Claim
                      </button>
                    )}
                  </div>

                  {c.adminNote && (
                    <div className="bg-blue-50 border border-blue-200 text-blue-900 rounded-lg p-3 text-sm">
                      <strong>Admin Message:</strong> {c.adminNote}
                    </div>
                  )}

                  {/* More Info Requested Form */}
                  {c.status === 'MORE_INFO_REQUESTED' && (
                    <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 space-y-3">
                      <p className="text-sm font-semibold text-purple-900">Submit Additional Verification Information</p>
                      <textarea
                        rows={3}
                        value={infoInputs[c.id] || ''}
                        onChange={(e) => setInfoInputs((p) => ({ ...p, [c.id]: e.target.value }))}
                        placeholder="Provide the extra details requested by the administrator..."
                        className="w-full px-3 py-2 border border-purple-300 rounded-lg text-sm bg-white"
                      />
                      <input
                        type="file"
                        accept="image/*,application/pdf"
                        multiple
                        onChange={(e) => setInfoFiles((p) => ({ ...p, [c.id]: Array.from(e.target.files || []) }))}
                        className="text-xs"
                      />
                      <div>
                        <button
                          onClick={() => handleSubmitAdditionalInfo(c.id)}
                          className="bg-primary text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-blue-900"
                        >
                          Send Additional Info
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Approved -> Schedule Pickup */}
                  {c.status === 'APPROVED' && (
                    <div className="bg-green-50 border border-green-200 rounded-lg p-4 space-y-3">
                      <div className="flex items-center gap-2 text-green-900 font-semibold text-sm">
                        <Calendar className="w-4 h-4" />
                        <span>Claim Approved — Schedule Your Pickup</span>
                      </div>
                      <p className="text-sm text-green-900">
                        <strong>Pickup Location:</strong> {c.pickupLocation || 'University Lost & Found Office'}
                      </p>
                      {c.pickupTime && (
                        <p className="text-sm text-green-900">
                          <strong>Scheduled Appointment:</strong> {formatDateTime(c.pickupTime)}
                        </p>
                      )}
                      <div className="flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                        <input
                          type="datetime-local"
                          value={pickupInputs[c.id] || ''}
                          onChange={(e) => setPickupInputs((p) => ({ ...p, [c.id]: e.target.value }))}
                          className="px-3 py-2 border border-green-300 rounded-lg text-sm bg-white"
                        />
                        <button
                          onClick={() => handleSchedulePickup(c.id)}
                          className="bg-green-700 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-green-800"
                        >
                          {c.pickupTime ? 'Reschedule Pickup' : 'Confirm Pickup Time'}
                        </button>
                      </div>
                      <p className="text-xs text-green-800">
                        <strong>What to bring:</strong> Your valid OUSL Student/Staff ID card and any original proof of ownership (receipt, warranty card, or unlocking password for electronics).
                      </p>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Edit Lost Report Modal */}
      {editReport && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-lg w-full p-6 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-primary">Edit Report {editReport.trackingNumber}</h2>
              <button onClick={() => setEditReport(null)} aria-label="Close"><X className="w-5 h-5" /></button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editForm.description}
                  onChange={(e) => setEditForm((p) => ({ ...p, description: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  required
                  minLength={20}
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Lost Location</label>
                <input
                  type="text"
                  value={editForm.lostLocation}
                  onChange={(e) => setEditForm((p) => ({ ...p, lostLocation: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Serial Number / Markings</label>
                <input
                  type="text"
                  value={editForm.serialNumberOrMarkings}
                  onChange={(e) => setEditForm((p) => ({ ...p, serialNumberOrMarkings: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Distinguishing Features</label>
                <textarea
                  rows={2}
                  value={editForm.distinguishingFeatures}
                  onChange={(e) => setEditForm((p) => ({ ...p, distinguishingFeatures: e.target.value }))}
                  className="w-full px-3 py-2 border rounded-lg text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Estimated Value</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.estimatedValue}
                    onChange={(e) => setEditForm((p) => ({ ...p, estimatedValue: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Reward Amount</label>
                  <input
                    type="number"
                    min="0"
                    value={editForm.rewardAmount}
                    onChange={(e) => setEditForm((p) => ({ ...p, rewardAmount: e.target.value }))}
                    className="w-full px-3 py-2 border rounded-lg text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Add Additional Photos (max 3 total)</label>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  onChange={(e) => setEditPhotos(Array.from(e.target.files || []))}
                  className="text-xs"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setEditReport(null)} className="px-4 py-2 border rounded-lg text-sm">
                  Cancel
                </button>
                <button type="submit" disabled={editSaving} className="px-5 py-2 bg-primary text-white rounded-lg text-sm font-semibold disabled:opacity-50">
                  {editSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default MyItems;
