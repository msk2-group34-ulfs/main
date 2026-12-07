import { useEffect, useState } from 'react';
import { User, Mail, Shield, Phone, Bell, Lock, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { validateStrongPassword, formatDate } from '../../constants';

const Profile = () => {
  const navigate = useNavigate();
  const { logout, updateUserName } = useAuth();

  const [profile, setProfile] = useState(null);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [emailNotifications, setEmailNotifications] = useState(true);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdSaving, setPwdSaving] = useState(false);
  const [pwdMsg, setPwdMsg] = useState('');
  const [pwdErr, setPwdErr] = useState('');

  useEffect(() => {
    let active = true;
    api
      .get('/user/me')
      .then((res) => {
        if (!active) return;
        setProfile(res.data);
        setFullName(res.data.fullName || '');
        setPhone(res.data.phone || '');
        setEmailNotifications(Boolean(res.data.emailNotifications));
      })
      .catch((err) => {
        if (active) setProfileErr(getErrorMessage(err, 'Failed to load profile'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');
    setSaving(true);
    try {
      const res = await api.put('/user/me', {
        fullName: fullName.trim(),
        phone: phone.trim(),
        emailNotifications,
      });
      setProfile(res.data);
      updateUserName(res.data.fullName);
      setProfileMsg('Profile updated successfully.');
    } catch (err) {
      setProfileErr(getErrorMessage(err, 'Failed to update profile'));
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwdMsg('');
    setPwdErr('');

    if (newPassword !== confirmPassword) {
      setPwdErr('New passwords do not match');
      return;
    }
    const validation = validateStrongPassword(newPassword);
    if (validation) {
      setPwdErr(validation);
      return;
    }

    setPwdSaving(true);
    try {
      const res = await api.put('/user/me/password', { currentPassword, newPassword });
      setPwdMsg(res.data?.message || 'Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPwdErr(getErrorMessage(err, 'Failed to change password'));
    } finally {
      setPwdSaving(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (loading) {
    return <div className="min-h-screen bg-gray-50 p-10 text-center text-gray-600">Loading profile...</div>;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4">
      <div className="max-w-3xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-primary">My Profile &amp; Preferences</h1>
            {profile?.createdAt && (
              <p className="text-sm text-gray-500">Member since {formatDate(profile.createdAt)}</p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 bg-red-500 text-white px-4 py-2 rounded-lg hover:bg-red-600 transition font-medium"
          >
            <LogOut className="w-4 h-4" />
            <span>Logout</span>
          </button>
        </div>

        {/* Account Info & Preferences */}
        <form onSubmit={handleSaveProfile} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <h2 className="text-xl font-bold text-gray-800">Account Information</h2>

          {profileErr && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2.5 rounded text-sm">
              {profileErr}
            </div>
          )}
          {profileMsg && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2.5 rounded text-sm">
              {profileMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex items-center gap-3 bg-gray-50 border rounded-lg p-3">
              <Mail className="w-5 h-5 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">University Email</p>
                <p className="font-medium text-gray-900">{profile?.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-gray-50 border rounded-lg p-3">
              <Shield className="w-5 h-5 text-gray-500" />
              <div>
                <p className="text-xs text-gray-500">Role</p>
                <p className="font-medium text-gray-900">{profile?.role}</p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-gray-700 mb-1">
                Full Name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="prof-phone" className="block text-sm font-medium text-gray-700 mb-1">
                Phone Number (Optional)
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-3 text-gray-400 w-4 h-4" />
                <input
                  id="prof-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+94 7X XXX XXXX"
                  className="w-full pl-9 pr-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <label className="flex items-center gap-3 pt-2 cursor-pointer">
            <input
              type="checkbox"
              checked={emailNotifications}
              onChange={(e) => setEmailNotifications(e.target.checked)}
              className="w-4 h-4 accent-primary"
            />
            <Bell className="w-4 h-4 text-gray-500" />
            <span className="text-sm text-gray-700">
              Receive email notifications for potential matches, claim status updates, and announcements
            </span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-900 transition disabled:opacity-50"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </form>

        {/* Change Password */}
        <form onSubmit={handleChangePassword} className="bg-white rounded-xl shadow-sm p-6 space-y-4">
          <div className="flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold text-gray-800">Change Password</h2>
          </div>

          {pwdErr && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-2.5 rounded text-sm">
              {pwdErr}
            </div>
          )}
          {pwdMsg && (
            <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-2.5 rounded text-sm">
              {pwdMsg}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pwd-current" className="block text-sm font-medium text-gray-700 mb-1">
                Current Password
              </label>
              <input
                id="pwd-current"
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              />
            </div>
            <div>
              <label htmlFor="pwd-new" className="block text-sm font-medium text-gray-700 mb-1">
                New Password
              </label>
              <input
                id="pwd-new"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
            </div>
            <div>
              <label htmlFor="pwd-confirm" className="block text-sm font-medium text-gray-700 mb-1">
                Confirm New Password
              </label>
              <input
                id="pwd-confirm"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3 py-2.5 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
                minLength={8}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={pwdSaving}
            className="bg-secondary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-blue-700 transition disabled:opacity-50"
          >
            {pwdSaving ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default Profile;
