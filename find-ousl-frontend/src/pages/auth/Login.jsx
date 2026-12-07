import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Mail, Lock, Users, Home as HomeIcon } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import campusImage from '../../assets/images/ousl-campus.jpg';
import ouslLogo from '../../assets/images/ousl-logo.png';

const Login = () => {
  const [userRole, setUserRole] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const payload = {
        email: email.trim(),
        password,
        ...(userRole ? { role: userRole.toUpperCase() } : {}),
      };
      const response = await api.post('/auth/login', payload);
      login(response.data);

      const from = location.state?.from;
      if (from) {
        navigate(from, { replace: true });
      } else if ((response.data.role || '').toUpperCase() === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(getErrorMessage(err, 'Invalid credentials. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side - Login Form */}
      <div className="w-full lg:w-1/2 flex items-center justify-center bg-gray-50 p-8 relative">
        <button
          onClick={() => navigate('/')}
          className="absolute top-6 right-6 flex items-center gap-2 text-gray-600 hover:text-primary transition font-semibold"
        >
          <HomeIcon className="w-5 h-5" />
          <span>Home</span>
        </button>

        <div className="max-w-md w-full">
          <div className="flex items-center gap-3 mb-8">
            <img src={ouslLogo} alt="OUSL Logo" className="h-12 w-12 object-contain" />
            <span className="text-2xl font-bold">OUSL Lost &amp; Found System</span>
          </div>

          <h2 className="text-3xl font-bold text-primary mb-2">Welcome Back</h2>
          <p className="text-gray-600 mb-8">Sign in with your university email and password.</p>

          {error && (
            <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="sr-only" htmlFor="login-role">User Role</label>
              <div className="relative">
                <Users className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                <select
                  id="login-role"
                  value={userRole}
                  onChange={(e) => setUserRole(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">All Roles (Auto-detect)</option>
                  <option value="STUDENT">Student</option>
                  <option value="STAFF">Staff</option>
                  <option value="ADMIN">Admin</option>
                </select>
              </div>
            </div>

            <div>
              <label className="sr-only" htmlFor="login-email">University Email</label>
              <div className="relative">
                <Mail className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                <input
                  id="login-email"
                  type="email"
                  placeholder="University Email (e.g., name@ousl.lk)"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div>
              <label className="sr-only" htmlFor="login-password">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                <input
                  id="login-password"
                  type="password"
                  placeholder="Password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
              </div>
            </div>

            <div className="text-right">
              <Link to="/forgot-password" className="text-sm text-primary hover:underline">
                Forgot your password?
              </Link>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition disabled:opacity-50"
            >
              {loading ? 'Logging in...' : 'Login'}
            </button>
          </form>

          <p className="text-center mt-6 text-gray-600">
            Don&apos;t have an account?{' '}
            <Link to="/signup" className="text-primary font-semibold hover:underline">
              Sign Up
            </Link>
          </p>
        </div>
      </div>

      {/* Right Side - Campus Image */}
      <div
        className="hidden lg:flex lg:w-1/2 bg-cover bg-center items-center justify-center text-white p-12"
        style={{
          backgroundImage: `url(${campusImage})`,
          backgroundBlendMode: 'overlay',
          backgroundColor: 'rgba(30, 58, 95, 0.8)',
        }}
      >
        <div className="text-center max-w-md">
          <h2 className="text-4xl font-bold mb-4">Your Trusted Companion</h2>
          <p className="text-lg">
            The official platform for reuniting lost items with their owners at the Open
            University of Sri Lanka.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
