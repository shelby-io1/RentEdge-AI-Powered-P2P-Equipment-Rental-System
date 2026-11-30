import React, { useContext, useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Zap, LogOut, MessageSquare, ShieldCheck, Home as HomeIcon
} from 'lucide-react';
import axios from 'axios';

const Navbar = ({ setSearchTerm }) => {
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
    <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 px-3 sm:px-4 lg:px-8 py-2.5 sm:py-3">
      <div className="w-full flex items-center justify-between gap-2 sm:gap-4">
        
        {/* Brand Logo */}
        <Link to={user ? '/home' : '/'} className="flex items-center gap-2 font-bold text-lg sm:text-xl tracking-tight text-gray-900 shrink-0">
          <div className="w-8 h-8 rounded-lg bg-gray-900 text-white flex items-center justify-center shadow-sm">
            <Zap className="w-4 h-4 fill-white" />
          </div>
          <span>RentEdge</span>
        </Link>

        {/* Navigation Links */}
        {user ? (
          <div className="flex items-center gap-1 sm:gap-2 text-xs font-semibold">
            <Link
              to="/home"
              title="Home"
              aria-label="Home"
              className={`flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full transition-colors ${
                isHome
                  ? 'bg-gray-900 text-white shadow-2xs'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <HomeIcon className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Home</span>
            </Link>

            <Link
              to="/dashboard"
              title="Profile"
              aria-label="Profile"
              className={`flex items-center gap-2 p-1.5 sm:pl-1.5 sm:pr-3.5 sm:py-1.5 rounded-full transition-colors ${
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
              <span className="hidden sm:inline">Profile</span>
            </Link>

            <Link
              to="/messages"
              title="Messages"
              aria-label="Messages"
              className={`relative flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full transition-colors ${
                isMessages
                  ? 'bg-gray-900 text-white shadow-2xs'
                  : 'text-gray-700 hover:text-gray-900 hover:bg-gray-100'
              }`}
            >
              <MessageSquare className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Message</span>
              {unreadCount > 0 && (
                <span className="sm:ml-0.5 min-w-[17px] h-[17px] px-1 rounded-full bg-red-600 text-white text-[10px] font-bold flex items-center justify-center leading-none">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </Link>

            <button
              onClick={handleLogout}
              title="Logout"
              aria-label="Logout"
              className="flex items-center gap-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 px-2.5 sm:px-3.5 py-2 rounded-full transition-colors"
            >
              <LogOut className="w-4 h-4 sm:w-3.5 sm:h-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-2">
            <Link
              to="/login"
              className="text-gray-700 hover:text-gray-900 px-2.5 sm:px-3.5 py-1.5 rounded-full font-medium hover:bg-gray-100 transition-colors text-xs"
            >
              Sign in
            </Link>
            <Link
              to="/admin-login"
              className="inline-flex items-center gap-1 text-gray-800 hover:text-black bg-gray-100 hover:bg-gray-200 border border-gray-200 px-2.5 sm:px-3.5 py-1.5 rounded-full font-semibold transition-colors text-xs"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden xs:inline sm:inline">Admin</span>
            </Link>
            <Link
              to="/signup"
              className="bg-gray-900 hover:bg-black text-white px-3 sm:px-4 py-1.5 sm:py-2 rounded-full font-medium transition-colors shadow-2xs text-xs"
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
