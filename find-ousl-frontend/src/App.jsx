import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';

// Public Pages
import Home from './pages/public/Home';
import SearchItems from './pages/items/SearchItems';
import FoundItemDetail from './pages/items/FoundItemDetail';

// Auth Pages
import Login from './pages/auth/Login';
import Signup from './pages/auth/Signup';
import VerifyEmail from './pages/auth/VerifyEmail';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';

// Authenticated User Pages
import ReportLostItem from './pages/items/ReportLostItem';
import ReportFoundItem from './pages/items/ReportFoundItem';
import ClaimItem from './pages/items/ClaimItem';
import MyItems from './pages/items/MyItems';
import Notifications from './pages/items/Notifications';
import Profile from './pages/items/Profile';

// Admin Page
import AdminDashboard from './pages/admin/AdminDashboard';

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App min-h-screen bg-gray-50">
          <Routes>
            {/* Auth Routes - No Navbar */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Main App Routes - With Navbar */}
            <Route
              path="/*"
              element={
                <>
                  <Navbar />
                  <Routes>
                    <Route path="/" element={<Home />} />
                    <Route path="/search" element={<SearchItems />} />
                    <Route path="/found-items/:id" element={<FoundItemDetail />} />

                    <Route
                      path="/report-lost"
                      element={
                        <ProtectedRoute>
                          <ReportLostItem />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/report-found"
                      element={
                        <ProtectedRoute>
                          <ReportFoundItem />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/claim/:foundItemId"
                      element={
                        <ProtectedRoute>
                          <ClaimItem />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/my-items"
                      element={
                        <ProtectedRoute>
                          <MyItems />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/notifications"
                      element={
                        <ProtectedRoute>
                          <Notifications />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/profile"
                      element={
                        <ProtectedRoute>
                          <Profile />
                        </ProtectedRoute>
                      }
                    />
                    <Route
                      path="/admin"
                      element={
                        <AdminRoute>
                          <AdminDashboard />
                        </AdminRoute>
                      }
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                  </Routes>
                </>
              }
            />
          </Routes>
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
