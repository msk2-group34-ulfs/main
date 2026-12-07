import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle, AlertCircle, Loader2 } from 'lucide-react';
import api, { getErrorMessage } from '../../services/api';
import ouslLogo from '../../assets/images/ousl-logo.png';

const VerifyEmail = () => {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token');
  const [status, setStatus] = useState(token ? 'loading' : 'error');
  const [message, setMessage] = useState(
    token ? 'Verifying your email address...' : 'Missing verification token.'
  );
  const calledRef = useRef(false);

  useEffect(() => {
    if (!token || calledRef.current) return;
    calledRef.current = true;

    api
      .get('/auth/verify', { params: { token } })
      .then((res) => {
        setStatus('success');
        setMessage(res.data?.message || 'Email verified! You can now log in.');
      })
      .catch((err) => {
        setStatus('error');
        setMessage(getErrorMessage(err, 'Verification link is invalid or expired.'));
      });
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-6">
      <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8 text-center">
        <div className="flex items-center gap-3 mb-6 justify-center">
          <img src={ouslLogo} alt="OUSL Logo" className="h-12 w-12 object-contain" />
          <span className="text-xl font-bold text-primary">OUSL Lost &amp; Found</span>
        </div>

        {status === 'loading' && (
          <div className="py-6">
            <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-3" />
            <p className="text-gray-600">{message}</p>
          </div>
        )}

        {status === 'success' && (
          <div className="py-4">
            <CheckCircle className="w-14 h-14 text-green-600 mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Account Verified</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link
              to="/login"
              className="inline-block w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition"
            >
              Proceed to Login
            </Link>
          </div>
        )}

        {status === 'error' && (
          <div className="py-4">
            <AlertCircle className="w-14 h-14 text-red-500 mx-auto mb-3" />
            <h2 className="text-2xl font-bold text-gray-800 mb-2">Verification Failed</h2>
            <p className="text-gray-600 mb-6">{message}</p>
            <Link
              to="/login"
              className="inline-block w-full bg-primary text-white py-3 rounded-lg font-semibold hover:bg-blue-900 transition"
            >
              Back to Login
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};

export default VerifyEmail;
