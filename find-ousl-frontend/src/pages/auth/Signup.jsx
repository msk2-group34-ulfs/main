import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Users, Home as HomeIcon, CheckCircle } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import { validateStrongPassword } from '../../constants';
import campusImage from '../../assets/images/ousl-campus.jpg';
import ouslLogo from '../../assets/images/ousl-logo.png';

const Signup = () => {
  const [formData, setFormData] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    userRole: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [registeredMessage, setRegisteredMessage] = useState('');
  const [resendStatus, setResendStatus] = useState('');
  const [resending, setResending] = useState(false);

  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    const pwdError = validateStrongPassword(formData.password);
    if (pwdError) {
      setError(pwdError);
      return;
    }

    setLoading(true);
    try {
      const response = await api.post('/auth/register', {
        fullName: formData.fullName.trim(),
        email: formData.email.trim(),
        password: formData.password,
        role: formData.userRole.toUpperCase(),
      });
      setRegisteredMessage(
        response.data?.message || 'Account created. Please check your university email to verify your account.'
      );
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResending(true);
    setResendStatus('');
    try {
      const res = await api.post('/auth/resend-verification', { email: formData.email.trim() });
      setResendStatus(res.data?.message || 'Verification link resent.');
    } catch (err) {
      setResendStatus(getErrorMessage(err, 'Could not resend verification email.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Side */}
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

          {registeredMessage ? (
            <div className="bg-white rounded-xl shadow-md p-6 border border-green-200">
              <div className="flex items-center gap-3 text-green-700 mb-3">
                <CheckCircle className="w-8 h-8 shrink-0" />
                <h2 className="text-2xl font-bold">Verify Your Email</h2>
              </div>
              <p className="text-gray-700 mb-4">{registeredMessage}</p>
              <p className="text-sm text-gray-500 mb-6">
                We sent a verification link to <strong>{formData.email}</strong>. Activate your account before logging in.
              </p>

              {resendStatus && (
                <div className="bg-blue-50 text-blue-800 text-sm px-3 py-2 rounded mb-4">
                  {resendStatus}
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3">
                <Link
                  to="/login"
                  className="flex-1 text-center bg-primary text-white py-2.5 rounded-lg font-semibold hover:bg-blue-900 transition"
                >
                  Go to Login
                </Link>
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending}
                  className="flex-1 border border-primary text-primary py-2.5 rounded-lg font-semibold hover:bg-blue-50 transition disabled:opacity-50"
                >
                  {resending ? 'Sending...' : 'Resend Email'}
                </button>
              </div>
            </div>
          ) : (
            <>
              <h2 className="text-3xl font-bold text-primary mb-2">Create Account</h2>
              <p className="text-gray-600 mb-6">Register with your OUSL email (@ousl.lk or @ou.ac.lk).</p>

              {error && (
                <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded mb-4 text-sm">
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="relative">
                  <User className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                  <input
                    type="text"
                    name="fullName"
                    placeholder="Full Name"
                    value={formData.fullName}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="relative">
                  <Mail className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                  <input
                    type="email"
                    name="email"
                    placeholder="University Email (e.g., s23010597@ousl.lk)"
                    value={formData.email}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                  <input
                    type="password"
                    name="password"
                    placeholder="Password (8+ chars, upper, lower, number, symbol)"
                    value={formData.password}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    minLength={8}
                  />
                </div>

                <div className="relative">
                  <Lock className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                  <input
                    type="password"
                    name="confirmPassword"
                    placeholder="Confirm Password"
                    value={formData.confirmPassword}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                    required
                    minLength={8}
                  />
                </div>

                <div className="relative">
                  <Users className="absolute left-3 top-3.5 text-gray-400 w-5 h-5" />
                  <select
                    name="userRole"
                    value={formData.userRole}
                    onChange={handleChange}
                    className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                    required
                  >
                    <option value="">Select User Role</option>
                    <option value="STUDENT">Student</option>
                    <option value="STAFF">Staff</option>
                  </select>
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition disabled:opacity-50"
                >
                  {loading ? 'Creating Account...' : 'Sign Up'}
                </button>
              </form>

              <p className="text-center mt-6 text-gray-600">
                Already have an account?{' '}
                <Link to="/login" className="text-primary font-semibold hover:underline">
                  Login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>

      {/* Right Side */}
      <div
        className="hidden lg:flex lg:w-1/2 bg-cover bg-center items-center justify-center text-white p-12"
        style={{
          backgroundImage: `url(${campusImage})`,
          backgroundBlendMode: 'overlay',
          backgroundColor: 'rgba(30, 58, 95, 0.8)',
        }}
      >
        <div className="text-center max-w-md">
          <h2 className="text-4xl font-bold mb-4">Join Our Community</h2>
          <p className="text-lg">
            Create your account today and start connecting lost items with their rightful owners at OUSL.
          </p>
        </div>
      </div>
    </div>
  );
};

export default Signup;
