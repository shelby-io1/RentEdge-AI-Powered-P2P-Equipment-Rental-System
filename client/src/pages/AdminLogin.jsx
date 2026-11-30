import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Zap, ShieldCheck, ArrowLeft, Lock, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

const AdminLogin = () => {
  const { adminLogin } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await axios.post('/api/auth/admin-login', { email, password });
      adminLogin(res.data.user, res.data.token);
      navigate('/admin');
    } catch (err) {
      if (!err.response || err.response.status === 404 || err.response.status >= 502) {
        setError('Unable to reach the RentEdge server. Please try again in a few seconds.');
      } else {
        setError(err.response?.data?.message || 'Invalid admin credentials. Access denied.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20 pb-8 sm:py-4 bg-[#F5F5F3] relative">
      {/* Top Left Back Arrow Button */}
      <Link
        to="/"
        className="absolute top-5 left-4 sm:top-8 sm:left-8 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/80 backdrop-blur-md hover:bg-white text-gray-700 hover:text-gray-900 border border-gray-200/80 shadow-2xs transition-all text-xs font-semibold group"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        <span>Back to Home</span>
      </Link>

      <div className="w-full max-w-md bg-white rounded-3xl shadow-xl border border-gray-200 p-8">
        <div className="flex flex-col items-center mb-6">
          <div className="w-10 h-10 rounded-xl bg-gray-900 text-white flex items-center justify-center mb-3 shadow-sm">
            <Zap className="w-5 h-5 fill-white" />
          </div>
          <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-gray-700 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full mb-1.5">
            <Lock className="w-3 h-3" /> Admin Portal
          </span>
          <h2 className="text-xl font-bold text-gray-900">RentEdge Admin</h2>
          <p className="text-xs text-gray-500">Sign in to the RentEdge Admin Control Center</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4 border border-red-100">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-gray-600 mb-1 font-medium">Admin Email</label>
            <input
              type="email"
              required
              placeholder="admin@rentedge.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1 font-medium">Admin Password</label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 pr-10 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-gray-900 hover:bg-black disabled:opacity-60 text-white font-semibold rounded-xl shadow-md transition-all mt-2 flex items-center justify-center gap-2"
          >
            <ShieldCheck className="w-4 h-4" />
            <span>{loading ? 'Verifying...' : 'Sign in as Admin'}</span>
          </button>

          <p className="text-center text-xs text-gray-500 mt-4">
            Not an admin?{' '}
            <Link to="/login" className="text-gray-900 font-semibold underline">
              User Sign in
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default AdminLogin;
