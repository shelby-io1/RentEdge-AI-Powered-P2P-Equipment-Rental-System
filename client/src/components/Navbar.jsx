import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Zap, Search, LogOut, MessageSquare, ShieldCheck, Home as HomeIcon
} from 'lucide-react';
import axios from 'axios';

const Navbar = ({ searchTerm, setSearchTerm }) => {
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();
  const [unreadCount, setUnreadCount] = useState(0);

  const hideNavbarRoutes = ['/', '/login', '/signup', '/admin-login', '/admin'];
  const userId = user?._id || user?.id;

  useEffect(() => {
    if (!userId) {
      setUnreadCount(0);
      return;
    }

    const fetchUnread = async () => {
      try {
        const res = await axios.get(`/api/messages/unread/${userId}`);
        if (typeof res.data?.unreadCount === 'number') {
          setUnreadCount(res.data.unreadCount);
        }
      } catch (err) {
        // Ignore transient network errors
      }
    };

    fetchUnread();
    const interval = setInterval(fetchUnread, 5000);
    const handleMessagesRead = () => fetchUnread();
    window.addEventListener('messages-read', handleMessagesRead);

    return () => {
      clearInterval(interval);
      window.removeEventListener('messages-read', handleMessagesRead);
    };
  }, [userId, location.pathname]);

  if (hideNavbarRoutes.includes(location.pathname)) {
    return null;
  }

  const handleLogout = () => {
    if (setSearchTerm) setSearchTerm('');
    navigate('/', { replace: true });
    logout();
  };

  const isHome = location.pathname === '/home' || location.pathname === '/browse';
  const isProfile = location.pathname === '/dashboard';
  const isMessages = location.pathname === '/messages';

  return (
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 px-4 lg:px-8 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
        
        {/* Brand Logo */}
        <Link to={user ? '/home' : '/'} className="flex items-center gap-2 font-bold text-xl tracking-tight text-gray-900 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gray-900 text-white flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <span>RentEdge</span>
        </Link>

        {/* Global Search Bar */}
        <div className="flex-1 max-w-xl hidden md:block">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                if (location.pathname !== '/home' && location.pathname !== '/browse') {
                  navigate('/home');
                }
              }}
              placeholder="Search cameras, drills, generators..."
              className="w-full pl-10 pr-4 py-2 bg-gray-100/80 hover:bg-gray-100 focus:bg-white text-sm rounded-full border border-transparent focus:border-gray-300 focus:outline-none transition-all"
            />
          </div>
        </div>

        {/* Navigation Links */}
        {user ? (
          <div className="flex items-center gap-1.5 sm:gap-2 text-xs font-semibold">
            <Link
              to="/home"
              className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full transition-colors ${
                isHome
                  ? 'bg-gray-900 text-white shadow-2xs'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <HomeIcon className="w-3.5 h-3.5" />
              <span>Home</span>
            </Link>

            <Link
              to="/dashboard"
              className={`flex items-center gap-2 pl-1.5 pr-3.5 py-1.5 rounded-full transition-colors ${
                isProfile
                  ? 'bg-gray-900 text-white shadow-2xs'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <span className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0 ${
                isProfile ? 'bg-white text-gray-900' : 'bg-gray-900 text-white'
              }`}>
                {user.avatar ? (
                  <img src={user.avatar} alt="Profile" className="w-full h-full object-cover" />
                ) : (
                  <span>{user.firstName?.[0] || 'U'}{user.lastName?.[0] || ''}</span>
                )}
              </span>
              <span>Profile</span>
            </Link>

            <Link
              to="/messages"
              className={`relative flex items-center gap-1.5 px-3.5 py-2 rounded-full transition-colors ${
                isMessages
                  ? 'bg-gray-900 text-white shadow-2xs'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Message</span>
              {unreadCount > 0 && (
                <span className="ml-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 px-3.5 py-2 rounded-full transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="text-gray-700 hover:text-gray-900 px-3.5 py-1.5 rounded-full font-medium hover:bg-gray-100 transition-colors text-xs"
            >
              Sign in
            </Link>
            <Link
              to="/admin-login"
              className="inline-flex items-center gap-1 text-indigo-700 hover:text-indigo-900 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 px-3.5 py-1.5 rounded-full font-semibold transition-colors text-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Admin</span>
            </Link>
            <Link
              to="/signup"
              className="bg-gray-900 hover:bg-black text-white px-4 py-2 rounded-full font-medium transition-colors shadow-2xs text-xs"
            >
              Sign up
            </Link>
          </div>
        )}

      </div>
    </header>
  );
};

export default Navbar;
