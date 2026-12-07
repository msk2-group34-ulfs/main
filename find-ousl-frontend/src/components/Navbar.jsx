import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Bell, User, Menu, X, ShieldCheck } from 'lucide-react';
import ouslLogo from '../assets/images/ousl-logo.png';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';

const Navbar = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, isAdmin, user } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) return undefined;
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get('/notifications/unread-count');
        if (!cancelled) setUnreadCount(res.data?.count || 0);
      } catch {
        // Ignore transient errors
      }
    };
    load();
    const timer = setInterval(load, 60000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [isLoggedIn, location.pathname]);

  const displayUnread = isLoggedIn ? unreadCount : 0;

  const closeMobile = () => setMobileOpen(false);

  const navLinkClass = (path) =>
    `transition font-medium ${
      location.pathname === path ? 'text-primary font-semibold' : 'text-gray-700 hover:text-primary'
    }`;

  return (
    <nav className="bg-white shadow-md sticky top-0 z-30">
      <div className="container mx-auto px-4 py-3 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <img src={ouslLogo} alt="OUSL Logo" className="h-10 w-10 object-contain" />
          <span className="text-lg sm:text-xl font-bold text-primary">OUSL Lost &amp; Found</span>
        </Link>

        {/* Desktop Nav */}
        <div className="hidden md:flex items-center gap-5">
          <Link to="/" className={navLinkClass('/')}>Home</Link>
          <Link to="/search" className={navLinkClass('/search')}>Search Items</Link>
          <Link to="/report-lost" className={navLinkClass('/report-lost')}>Report Lost</Link>
          <Link to="/report-found" className={navLinkClass('/report-found')}>Report Found</Link>
          {isLoggedIn && (
            <Link to="/my-items" className={navLinkClass('/my-items')}>My Items</Link>
          )}
          {isAdmin && (
            <Link
              to="/admin"
              className={`flex items-center gap-1 ${navLinkClass('/admin')}`}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Admin</span>
            </Link>
          )}

          {isLoggedIn && (
            <button
              onClick={() => navigate('/notifications')}
              className="relative hover:opacity-80 transition p-1"
              aria-label="Notifications"
            >
              <Bell className="w-6 h-6 text-gray-700" />
              {displayUnread > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center font-semibold">
                  {displayUnread > 99 ? '99+' : displayUnread}
                </span>
              )}
            </button>
          )}

          {isLoggedIn ? (
            <button
              onClick={() => navigate('/profile')}
              className="flex items-center gap-2 bg-primary text-white rounded-full px-3 py-1.5 hover:bg-blue-900 transition text-sm"
              aria-label="User Profile"
            >
              <User className="w-4 h-4" />
              <span className="max-w-[120px] truncate">{user?.fullName || 'Profile'}</span>
            </button>
          ) : (
            <div className="flex items-center gap-3">
              <button
                onClick={() => navigate('/login')}
                className="text-primary border border-primary px-4 py-1.5 rounded-lg hover:bg-blue-50 transition font-medium"
              >
                Login
              </button>
              <button
                onClick={() => navigate('/signup')}
                className="bg-primary text-white px-4 py-1.5 rounded-lg hover:bg-blue-900 transition font-medium"
              >
                Sign Up
              </button>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-3">
          {isLoggedIn && (
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-1"
              aria-label="Notifications"
            >
              <Bell className="w-6 h-6 text-gray-700" />
              {displayUnread > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full min-w-[18px] h-[18px] px-1 flex items-center justify-center">
                  {displayUnread > 99 ? '99+' : displayUnread}
                </span>
              )}
            </button>
          )}
          <button
            onClick={() => setMobileOpen((o) => !o)}
            className="p-2 text-gray-700 hover:text-primary"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-gray-100 bg-white px-4 py-4 space-y-3" onClick={closeMobile}>
          <Link to="/" className="block py-1 text-gray-700 hover:text-primary">Home</Link>
          <Link to="/search" className="block py-1 text-gray-700 hover:text-primary">Search Items</Link>
          <Link to="/report-lost" className="block py-1 text-gray-700 hover:text-primary">Report Lost Item</Link>
          <Link to="/report-found" className="block py-1 text-gray-700 hover:text-primary">Report Found Item</Link>
          {isLoggedIn && (
            <Link to="/my-items" className="block py-1 text-gray-700 hover:text-primary">My Items</Link>
          )}
          {isAdmin && (
            <Link to="/admin" className="block py-1 text-primary font-semibold">Admin Dashboard</Link>
          )}
          <div className="pt-2 border-t border-gray-100">
            {isLoggedIn ? (
              <Link to="/profile" className="block py-1 text-primary font-semibold">
                My Profile ({user?.fullName || user?.email})
              </Link>
            ) : (
              <div className="flex gap-3">
                <button
                  onClick={() => navigate('/login')}
                  className="flex-1 text-primary border border-primary py-2 rounded-lg font-medium"
                >
                  Login
                </button>
                <button
                  onClick={() => navigate('/signup')}
                  className="flex-1 bg-primary text-white py-2 rounded-lg font-medium"
                >
                  Sign Up
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </nav>
  );
};

export default Navbar;
