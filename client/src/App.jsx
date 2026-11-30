import React, { useState, useContext, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { AuthProvider, AuthContext } from './context/AuthContext';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ChatbotWidget from './components/ChatbotWidget';

import Home from './pages/Home';
import EquipmentDetail from './pages/EquipmentDetail';
import Booking from './pages/Booking';
import Dashboard from './pages/Dashboard';
import Rating from './pages/Rating';
import ListEquipment from './pages/ListEquipment';
import Register from './pages/Register';
import Login from './pages/Login';
import AdminLogin from './pages/AdminLogin';
import AdminDashboard from './pages/AdminDashboard';
import Messages from './pages/Messages';
import Landing from './pages/Landing';
import UserProfile from './pages/UserProfile';

// Reset logout flag once user reaches public landing/auth pages
const LogoutResetWatcher = () => {
  const location = useLocation();
  const { clearLoggingOut } = useContext(AuthContext);

  useEffect(() => {
    if (location.pathname === '/' || location.pathname === '/login' || location.pathname === '/admin-login') {
      clearLoggingOut();
    }
  }, [location.pathname, clearLoggingOut]);

  return null;
};

// Protected Route Guard (Regular Users Only)
const ProtectedRoute = ({ children }) => {
  const { user, adminUser, isLoggingOutRef } = useContext(AuthContext);
  if (!user || user.role === 'admin') {
    if (isLoggingOutRef?.current) {
      return <Navigate to="/" replace />;
    }
    if (adminUser && !user) {
      return <Navigate to="/admin" replace />;
    }
    return <Navigate to="/login" replace />;
  }
  return children;
};

// Admin Protected Route Guard
const AdminRoute = ({ children }) => {
  const { adminUser, isLoggingOutRef } = useContext(AuthContext);
  if (!adminUser || adminUser.role !== 'admin') {
    return <Navigate to={isLoggingOutRef?.current ? '/' : '/admin-login'} replace />;
  }
  return children;
};

function App() {
  const [searchTerm, setSearchTerm] = useState('');

  return (
    <AuthProvider>
      <Router>
        <LogoutResetWatcher />
        <div className="min-h-screen flex flex-col justify-between bg-[#F5F5F3] font-['Inter',sans-serif]">
          <div>
            <Navbar searchTerm={searchTerm} setSearchTerm={setSearchTerm} />
            <main>
              <Routes>
                {/* Public Unauthenticated Landing & Auth Pages */}
                <Route path="/" element={<Landing />} />
                <Route path="/signup" element={<Register />} />
                <Route path="/login" element={<Login />} />
                <Route path="/admin-login" element={<AdminLogin />} />

                {/* STRICTLY PROTECTED ROUTES - Requires Login or Signup */}
                <Route path="/home" element={<ProtectedRoute><Home searchTerm={searchTerm} setSearchTerm={setSearchTerm} /></ProtectedRoute>} />
                <Route path="/browse" element={<ProtectedRoute><Home searchTerm={searchTerm} setSearchTerm={setSearchTerm} /></ProtectedRoute>} />
                <Route path="/equipment/:id" element={<ProtectedRoute><EquipmentDetail /></ProtectedRoute>} />
                <Route path="/booking" element={<ProtectedRoute><Booking /></ProtectedRoute>} />
                <Route path="/dashboard" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                <Route path="/user/:id" element={<ProtectedRoute><UserProfile /></ProtectedRoute>} />
                <Route path="/messages" element={<ProtectedRoute><Messages /></ProtectedRoute>} />
                <Route path="/rating" element={<ProtectedRoute><Rating /></ProtectedRoute>} />
                <Route path="/list-equipment" element={<ProtectedRoute><ListEquipment /></ProtectedRoute>} />
                <Route path="/admin" element={<AdminRoute><AdminDashboard /></AdminRoute>} />
              </Routes>
            </main>
          </div>

          <Footer />
          <ChatbotWidget />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;
