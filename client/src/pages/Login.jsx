import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Zap, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

const Login = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const notice = sessionStorage.getItem('rentedge_auth_notice');
    if (notice) {
      setError(notice);
      sessionStorage.removeItem('rentedge_auth_notice');
    }
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const res = await axios.post('/api/auth/login', { email, password });
      login(res.data.user, res.data.token);
      if (res.data.user?.role === 'admin') {
        navigate('/admin');
      } else {
        navigate('/home');
      }
    } catch (err) {
      if (!err.response || err.response.status === 404 || err.response.status >= 502) {
        setError('Unable to reach the RentEdge server. Please try again in a few seconds.');
      } else {
        setError(err.response?.data?.message || 'Invalid email or password. Please check your credentials.');
      }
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
          <div className="w-10 h-10 rounded-xl bg-gray-900 text-white flex items-center justify-center mb-3">
            <Zap className="w-5 h-5 fill-white" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">Welcome back</h2>
          <p className="text-xs text-gray-500">Sign in to your RentEdge account</p>
        </div>

        {error && <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl mb-4">{error}</div>}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-gray-600 mb-1 font-medium">Email or Username</label>
            <input
              type="text"
              required
              placeholder="name@domain.com or @username"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-gray-600 mb-1 font-medium">Password</label>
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
            className="w-full py-3 bg-gray-900 hover:bg-black text-white font-semibold rounded-xl shadow-md transition-all mt-2"
          >
            Sign in
          </button>

          <p className="text-center text-xs text-gray-500 mt-4">
            Don't have an account?{' '}
            <Link to="/signup" className="text-gray-900 font-semibold underline">
              Create account
            </Link>
          </p>
        </form>
      </div>
    </div>
  );
};

export default Login;
