import { useCallback, useEffect, useState } from 'react';
import { ShieldCheck, Download, Send, CheckCircle, XCircle, HelpCircle, PackageCheck } from 'lucide-react';
import api, { fileUrl, getErrorMessage } from '../../services/api';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  CLAIM_STATUS_STYLES,
  FOUND_STATUS_STYLES,
  LOST_STATUS_STYLES,
  formatDate,
  formatDateTime,
  formatStatus,
} from '../../constants';

const AdminDashboard = () => {
  const [tab, setTab] = useState('overview');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  // Overview stats
  const [stats, setStats] = useState(null);

  // Claims
  const [claimStatus, setClaimStatus] = useState('PENDING');
  const [claimsData, setClaimsData] = useState({ content: [], totalPages: 0, last: true });
  const [claimForms, setClaimForms] = useState({});

  // Found inventory
  const [foundFilter, setFoundFilter] = useState({ status: '', category: '', q: '' });
  const [foundData, setFoundData] = useState({ content: [], totalPages: 0, last: true });
  const [csvRange, setCsvRange] = useState({ from: '', to: '' });

  // Lost reports
  const [lostFilter, setLostFilter] = useState({ status: '', category: '', q: '' });
  const [lostData, setLostData] = useState({ content: [], totalPages: 0, last: true });

  // Users
  const [userQuery, setUserQuery] = useState('');
  const [usersData, setUsersData] = useState({ content: [], totalPages: 0, last: true });

  // Announcements
  const [announcement, setAnnouncement] = useState({
    audience: 'ALL',
    title: '',
    message: '',
    sendEmail: false,
  });
  const [sendingAnn, setSendingAnn] = useState(false);

  const loadStats = useCallback(async () => {
    try {
      const res = await api.get('/admin/stats');
      setStats(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load admin statistics'));
    }
  }, []);

  const loadClaims = useCallback(async () => {
    try {
      const params = { page: 0, size: 20 };
      if (claimStatus) params.status = claimStatus;
      const res = await api.get('/admin/claims', { params });
      setClaimsData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load claims'));
    }
  }, [claimStatus]);

  const loadFound = useCallback(async () => {
    try {
      const params = { page: 0, size: 20 };
      if (foundFilter.status) params.status = foundFilter.status;
      if (foundFilter.category) params.category = foundFilter.category;
      if (foundFilter.q.trim()) params.q = foundFilter.q.trim();
      const res = await api.get('/admin/found-items', { params });
      setFoundData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load found items'));
    }
  }, [foundFilter]);

  const loadLost = useCallback(async () => {
    try {
      const params = { page: 0, size: 20 };
      if (lostFilter.status) params.status = lostFilter.status;
      if (lostFilter.category) params.category = lostFilter.category;
      if (lostFilter.q.trim()) params.q = lostFilter.q.trim();
      const res = await api.get('/admin/lost-items', { params });
      setLostData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load lost items'));
    }
  }, [lostFilter]);

  const loadUsers = useCallback(async () => {
    try {
      const params = { page: 0, size: 30 };
      if (userQuery.trim()) params.q = userQuery.trim();
      const res = await api.get('/admin/users', { params });
      setUsersData(res.data);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to load users'));
    }
  }, [userQuery]);

  useEffect(() => {
    setError('');
    if (tab === 'overview') loadStats();
    else if (tab === 'claims') loadClaims();
    else if (tab === 'found') loadFound();
    else if (tab === 'lost') loadLost();
    else if (tab === 'users') loadUsers();
  }, [tab, loadStats, loadClaims, loadFound, loadLost, loadUsers]);

  const handleClaimDecision = async (claimId, decision) => {
    const f = claimForms[claimId] || {};
    if (decision === 'APPROVE' && !(f.pickupLocation || '').trim()) {
      setError('Please enter a pickup location before approving the claim.');
      return;
    }
    setError('');
    try {
      await api.patch(`/admin/claims/${claimId}/decision`, {
        decision,
        note: f.note || '',
        pickupLocation: f.pickupLocation || '',
      });
      setNotice(`Claim #${claimId} updated (${decision}).`);
      loadClaims();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update claim'));
    }
  };

  const handleMarkCollected = async (claimId) => {
    setError('');
    try {
      await api.patch(`/admin/claims/${claimId}/collected`);
      setNotice(`Claim #${claimId} marked as collected!`);
      loadClaims();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to mark collected'));
    }
  };

  const handleUpdateFoundStatus = async (id, status) => {
    try {
      await api.patch(`/admin/found-items/${id}`, { status });
      setNotice(`Found item #${id} status updated to ${status}.`);
      loadFound();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update found item'));
    }
  };

  const handleExportCsv = async () => {
    try {
      const params = {};
      if (csvRange.from) params.from = csvRange.from;
      if (csvRange.to) params.to = csvRange.to;
      const res = await api.get('/admin/reports/inventory', { params, responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'ulfs-inventory-report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to export CSV'));
    }
  };

  const handleUpdateLostStatus = async (id, status) => {
    try {
      await api.patch(`/admin/lost-items/${id}/status`, { status });
      setNotice(`Lost report #${id} updated to ${status}.`);
      loadLost();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update lost item'));
    }
  };

  const handleUpdateUserRole = async (id, role) => {
    try {
      await api.patch(`/admin/users/${id}/role`, { role });
      setNotice(`User #${id} role updated to ${role}.`);
      loadUsers();
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update role'));
    }
  };

  const handleSendAnnouncement = async (e) => {
    e.preventDefault();
    setSendingAnn(true);
    setError('');
    try {
      const res = await api.post('/admin/announcements', announcement);
      setNotice(`Announcement sent to ${res.data?.recipients || 0} active user(s).`);
      setAnnouncement({ audience: 'ALL', title: '', message: '', sendEmail: false });
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to send announcement'));
    } finally {
      setSendingAnn(false);
    }
  };

  const tabClass = (t) =>
    `px-4 py-2.5 text-sm font-semibold border-b-2 transition whitespace-nowrap ${
      tab === t ? 'border-primary text-primary' : 'border-transparent text-gray-500 hover:text-gray-800'
    }`;

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="container mx-auto max-w-6xl">
        <div className="flex items-center gap-2 mb-6">
          <ShieldCheck className="w-8 h-8 text-primary" />
          <div>
            <h1 className="text-3xl font-bold text-primary">Admin Management Dashboard</h1>
            <p className="text-sm text-gray-600">Oversee inventory, review ownership claims, manage users, and send bulk announcements.</p>
          </div>
        </div>

        {error && (
          <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
            {error}
          </div>
        )}
        {notice && (
          <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded mb-4 text-sm">
            {notice}
          </div>
        )}

        <div className="flex border-b border-gray-200 mb-6 gap-1 overflow-x-auto">
          <button onClick={() => setTab('overview')} className={tabClass('overview')}>Overview</button>
          <button onClick={() => setTab('claims')} className={tabClass('claims')}>Claims Review</button>
          <button onClick={() => setTab('found')} className={tabClass('found')}>Found Inventory</button>
          <button onClick={() => setTab('lost')} className={tabClass('lost')}>Lost Reports</button>
          <button onClick={() => setTab('users')} className={tabClass('users')}>Users</button>
          <button onClick={() => setTab('announcements')} className={tabClass('announcements')}>Announcements</button>
        </div>

        {/* OVERVIEW */}
        {tab === 'overview' && stats && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <StatCard label="Total Users" value={stats.totalUsers} />
              <StatCard label="Active Lost Reports" value={`${stats.lostActive} / ${stats.lostTotal}`} />
              <StatCard label="Available Found Items" value={`${stats.foundAvailable} / ${stats.foundTotal}`} />
              <StatCard label="Pending Claims" value={stats.claimsPending} highlight />
              <StatCard label="Approved Claims" value={stats.claimsApproved} />
              <StatCard label="Collected Items" value={stats.claimsCollected} />
              <StatCard label="Recovery Rate" value={`${stats.recoveryRate}%`} />
              <StatCard label="Avg Claim Review" value={`${stats.avgResolutionHours} hrs`} />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <CategoryChart title="Found Items by Category" map={stats.foundByCategory} />
              <CategoryChart title="Lost Reports by Category" map={stats.lostByCategory} />
            </div>
          </div>
        )}

        {/* CLAIMS REVIEW */}
        {tab === 'claims' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-sm font-medium text-gray-700">Filter Status:</label>
              <select
                value={claimStatus}
                onChange={(e) => setClaimStatus(e.target.value)}
                className="px-3 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="MORE_INFO_REQUESTED">More Info Requested</option>
                <option value="APPROVED">Approved</option>
                <option value="COLLECTED">Collected</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>

            {claimsData.content.length === 0 ? (
              <div className="bg-white rounded-xl p-10 text-center text-gray-500">No claims match this filter.</div>
            ) : (
              claimsData.content.map((c) => {
                const form = claimForms[c.id] || { pickupLocation: c.pickupLocation || '', note: c.adminNote || '' };
                return (
                  <div key={c.id} className="bg-white rounded-xl shadow-sm border p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-gray-900">Claim #{c.id}</span>
                        <span className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${CLAIM_STATUS_STYLES[c.status] || ''}`}>
                          {formatStatus(c.status)}
                        </span>
                        {c.highValue && (
                          <span className="text-xs px-2 py-0.5 rounded-full bg-red-100 text-red-700 font-semibold">
                            High-Value Item
                          </span>
                        )}
                      </div>
                      <span className="text-xs text-gray-500">{formatDateTime(c.createdAt)}</span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                      <div className="bg-gray-50 rounded-lg p-3 space-y-1">
                        <p className="font-semibold text-primary">Found Item: {c.foundItem.trackingNumber}</p>
                        <p>{c.foundItem.description}</p>
                        <p className="text-xs text-gray-500">Found at: {c.foundItem.foundLocation}</p>
                      </div>
                      <div className="bg-gray-50 rounded-lg p-3 space-y-1">
                        <p className="font-semibold text-gray-900">Claimant: {c.claimantName} ({c.claimantEmail})</p>
                        {c.contactPhone && <p className="text-xs">Phone: {c.contactPhone}</p>}
                        {c.alternativeContact && <p className="text-xs">Alt Contact: {c.alternativeContact}</p>}
                        {c.lostTrackingNumber && <p className="text-xs">Linked Lost Report: {c.lostTrackingNumber}</p>}
                      </div>
                    </div>

                    <div className="text-sm space-y-1">
                      <p><strong>Ownership Description:</strong> {c.ownershipDescription}</p>
                      {c.proofDetails && <p><strong>Proof Details:</strong> {c.proofDetails}</p>}
                      {c.additionalInfo && (
                        <p className="bg-purple-50 p-2 rounded"><strong>Additional Info:</strong> {c.additionalInfo}</p>
                      )}
                      {c.proofUrls?.length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {c.proofUrls.map((u, idx) => (
                            <a
                              key={idx}
                              href={fileUrl(u)}
                              target="_blank"
                              rel="noreferrer"
                              className="text-xs text-secondary underline bg-blue-50 px-2.5 py-1 rounded"
                            >
                              Proof Attachment #{idx + 1}
                            </a>
                          ))}
                        </div>
                      )}
                    </div>

                    {(c.status === 'PENDING' || c.status === 'MORE_INFO_REQUESTED') && (
                      <div className="border-t pt-3 space-y-3">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <input
                            type="text"
                            placeholder="Pickup Location (required to approve)"
                            value={form.pickupLocation}
                            onChange={(e) =>
                              setClaimForms((p) => ({ ...p, [c.id]: { ...form, pickupLocation: e.target.value } }))
                            }
                            className="px-3 py-2 border rounded-lg text-sm"
                          />
                          <input
                            type="text"
                            placeholder="Admin Note / Reason / Questions"
                            value={form.note}
                            onChange={(e) =>
                              setClaimForms((p) => ({ ...p, [c.id]: { ...form, note: e.target.value } }))
                            }
                            className="px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            onClick={() => handleClaimDecision(c.id, 'APPROVE')}
                            className="inline-flex items-center gap-1 bg-green-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4" /> Approve
                          </button>
                          <button
                            onClick={() => handleClaimDecision(c.id, 'REQUEST_INFO')}
                            className="inline-flex items-center gap-1 bg-purple-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-purple-700"
                          >
                            <HelpCircle className="w-4 h-4" /> Request More Info
                          </button>
                          <button
                            onClick={() => handleClaimDecision(c.id, 'REJECT')}
                            className="inline-flex items-center gap-1 bg-red-600 text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-red-700"
                          >
                            <XCircle className="w-4 h-4" /> Reject
                          </button>
                        </div>
                      </div>
                    )}

                    {c.status === 'APPROVED' && (
                      <div className="border-t pt-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="text-xs text-gray-600">
                          Pickup: <strong>{c.pickupLocation}</strong>
                          {c.pickupTime ? ` at ${formatDateTime(c.pickupTime)}` : ' (not yet scheduled)'}
                        </div>
                        <button
                          onClick={() => handleMarkCollected(c.id)}
                          className="inline-flex items-center gap-1.5 bg-primary text-white px-4 py-2 rounded-lg text-xs font-semibold hover:bg-blue-900"
                        >
                          <PackageCheck className="w-4 h-4" /> Mark as Collected
                        </button>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* FOUND INVENTORY */}
        {tab === 'found' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-3 items-end justify-between">
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Search tracking / desc..."
                  value={foundFilter.q}
                  onChange={(e) => setFoundFilter((p) => ({ ...p, q: e.target.value }))}
                  className="px-3 py-2 border rounded-lg text-sm"
                />
                <select
                  value={foundFilter.status}
                  onChange={(e) => setFoundFilter((p) => ({ ...p, status: e.target.value }))}
                  className="px-3 py-2 border rounded-lg bg-white text-sm"
                >
                  <option value="">All Statuses</option>
                  <option value="AVAILABLE">Available</option>
                  <option value="CLAIM_PENDING">Claim Pending</option>
                  <option value="CLAIMED">Claimed</option>
                  <option value="DISPOSED">Disposed</option>
                </select>
                <select
                  value={foundFilter.category}
                  onChange={(e) => setFoundFilter((p) => ({ ...p, category: e.target.value }))}
                  className="px-3 py-2 border rounded-lg bg-white text-sm"
                >
                  <option value="">All Categories</option>
                  {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="date"
                  value={csvRange.from}
                  onChange={(e) => setCsvRange((p) => ({ ...p, from: e.target.value }))}
                  className="px-2 py-1.5 border rounded text-xs"
                />
                <input
                  type="date"
                  value={csvRange.to}
                  onChange={(e) => setCsvRange((p) => ({ ...p, to: e.target.value }))}
                  className="px-2 py-1.5 border rounded text-xs"
                />
                <button
                  onClick={handleExportCsv}
                  className="inline-flex items-center gap-1.5 bg-primary text-white px-3.5 py-2 rounded-lg text-xs font-semibold hover:bg-blue-900"
                >
                  <Download className="w-4 h-4" /> Export CSV
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600 border-b">
                  <tr>
                    <th className="p-3">Tracking</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Found Date</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {foundData.content.map((f) => (
                    <tr key={f.id}>
                      <td className="p-3 font-mono text-xs">{f.trackingNumber}</td>
                      <td className="p-3 text-xs">{CATEGORY_LABELS[f.category] || f.category}</td>
                      <td className="p-3 max-w-xs truncate">{f.description}</td>
                      <td className="p-3 text-xs">{f.foundLocation}</td>
                      <td className="p-3 text-xs">{formatDate(f.foundAt)}</td>
                      <td className="p-3">
                        <select
                          value={f.status}
                          onChange={(e) => handleUpdateFoundStatus(f.id, e.target.value)}
                          className={`text-xs px-2 py-1 rounded font-semibold border ${FOUND_STATUS_STYLES[f.status] || ''}`}
                        >
                          <option value="AVAILABLE">Available</option>
                          <option value="CLAIM_PENDING">Claim Pending</option>
                          <option value="CLAIMED">Claimed</option>
                          <option value="DISPOSED">Disposed</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* LOST REPORTS */}
        {tab === 'lost' && (
          <div className="space-y-4">
            <div className="bg-white rounded-xl shadow-sm p-4 flex flex-wrap gap-2">
              <input
                type="text"
                placeholder="Search tracking / desc..."
                value={lostFilter.q}
                onChange={(e) => setLostFilter((p) => ({ ...p, q: e.target.value }))}
                className="px-3 py-2 border rounded-lg text-sm"
              />
              <select
                value={lostFilter.status}
                onChange={(e) => setLostFilter((p) => ({ ...p, status: e.target.value }))}
                className="px-3 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="">All Statuses</option>
                <option value="ACTIVE">Active</option>
                <option value="POTENTIAL_MATCH">Potential Match</option>
                <option value="CLAIMED">Claimed</option>
                <option value="ARCHIVED">Archived</option>
              </select>
              <select
                value={lostFilter.category}
                onChange={(e) => setLostFilter((p) => ({ ...p, category: e.target.value }))}
                className="px-3 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="">All Categories</option>
                {CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>

            <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600 border-b">
                  <tr>
                    <th className="p-3">Tracking</th>
                    <th className="p-3">Category</th>
                    <th className="p-3">Description</th>
                    <th className="p-3">Location</th>
                    <th className="p-3">Lost Date</th>
                    <th className="p-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {lostData.content.map((l) => (
                    <tr key={l.id}>
                      <td className="p-3 font-mono text-xs">{l.trackingNumber}</td>
                      <td className="p-3 text-xs">{CATEGORY_LABELS[l.category] || l.category}</td>
                      <td className="p-3 max-w-xs truncate">{l.description}</td>
                      <td className="p-3 text-xs">{l.lostLocation}</td>
                      <td className="p-3 text-xs">{formatDate(l.lostAt)}</td>
                      <td className="p-3">
                        <select
                          value={l.status}
                          onChange={(e) => handleUpdateLostStatus(l.id, e.target.value)}
                          className={`text-xs px-2 py-1 rounded font-semibold border ${LOST_STATUS_STYLES[l.status] || ''}`}
                        >
                          <option value="ACTIVE">Active</option>
                          <option value="POTENTIAL_MATCH">Potential Match</option>
                          <option value="CLAIMED">Claimed</option>
                          <option value="ARCHIVED">Archived</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* USERS */}
        {tab === 'users' && (
          <div className="space-y-4">
            <input
              type="text"
              placeholder="Search users by name or email..."
              value={userQuery}
              onChange={(e) => setUserQuery(e.target.value)}
              className="px-3 py-2 border rounded-lg text-sm bg-white w-full max-w-sm"
            />
            <div className="bg-white rounded-xl shadow-sm overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-600 border-b">
                  <tr>
                    <th className="p-3">Name</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Verified</th>
                    <th className="p-3">Joined</th>
                    <th className="p-3">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {usersData.content.map((u) => (
                    <tr key={u.id}>
                      <td className="p-3 font-medium">{u.fullName}</td>
                      <td className="p-3 text-xs">{u.email}</td>
                      <td className="p-3 text-xs">
                        {u.enabled ? (
                          <span className="text-green-700 font-semibold">Yes</span>
                        ) : (
                          <span className="text-amber-700 font-semibold">Pending</span>
                        )}
                      </td>
                      <td className="p-3 text-xs">{formatDate(u.createdAt)}</td>
                      <td className="p-3">
                        <select
                          value={u.role}
                          onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                          className="text-xs px-2 py-1 border rounded bg-white font-semibold"
                        >
                          <option value="STUDENT">STUDENT</option>
                          <option value="STAFF">STAFF</option>
                          <option value="ADMIN">ADMIN</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ANNOUNCEMENTS */}
        {tab === 'announcements' && (
          <form onSubmit={handleSendAnnouncement} className="bg-white rounded-xl shadow-sm p-6 max-w-2xl space-y-4">
            <h2 className="text-xl font-bold text-gray-800">Send Bulk Communication</h2>
            <div>
              <label className="block text-sm font-medium mb-1">Target Audience</label>
              <select
                value={announcement.audience}
                onChange={(e) => setAnnouncement((p) => ({ ...p, audience: e.target.value }))}
                className="w-full px-3 py-2 border rounded-lg bg-white text-sm"
              >
                <option value="ALL">All Verified Users</option>
                <option value="STUDENT">Students Only</option>
                <option value="STAFF">Staff Only</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Title</label>
              <input
                type="text"
                value={announcement.title}
                onChange={(e) => setAnnouncement((p) => ({ ...p, title: e.target.value }))}
                placeholder="e.g., Unclaimed Item Disposal Reminder"
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Message</label>
              <textarea
                rows={4}
                value={announcement.message}
                onChange={(e) => setAnnouncement((p) => ({ ...p, message: e.target.value }))}
                placeholder="Write your announcement..."
                className="w-full px-3 py-2 border rounded-lg text-sm"
                required
              />
            </div>
            <label className="flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={announcement.sendEmail}
                onChange={(e) => setAnnouncement((p) => ({ ...p, sendEmail: e.target.checked }))}
                className="accent-primary"
              />
              <span>Also send via email to users who opted into email alerts</span>
            </label>
            <button
              type="submit"
              disabled={sendingAnn}
              className="inline-flex items-center gap-2 bg-primary text-white px-6 py-2.5 rounded-lg font-semibold text-sm hover:bg-blue-900 disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {sendingAnn ? 'Sending...' : 'Send Announcement'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ label, value, highlight }) => (
  <div className={`rounded-xl p-4 shadow-sm border ${highlight ? 'bg-amber-50 border-amber-200' : 'bg-white border-gray-100'}`}>
    <p className="text-xs text-gray-500 font-medium">{label}</p>
    <p className="text-2xl font-bold text-primary mt-1">{value}</p>
  </div>
);

const CategoryChart = ({ title, map }) => {
  const entries = Object.entries(map || {});
  const max = Math.max(1, ...entries.map(([, v]) => v));
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-5">
      <h3 className="font-bold text-gray-800 mb-4">{title}</h3>
      <div className="space-y-2.5">
        {entries.map(([cat, count]) => (
          <div key={cat}>
            <div className="flex justify-between text-xs text-gray-700 mb-1">
              <span>{CATEGORY_LABELS[cat] || cat}</span>
              <span className="font-semibold">{count}</span>
            </div>
            <div className="w-full bg-gray-100 rounded-full h-2">
              <div
                className="bg-primary h-2 rounded-full transition-all"
                style={{ width: `${Math.round((count / max) * 100)}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AdminDashboard;
