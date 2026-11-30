import React, { useState, useContext, useEffect } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { 
  LayoutDashboard, ShoppingBag, List, MessageSquare, DollarSign, Star, Settings, CheckCircle2, Clock, AlertCircle, PlusCircle, Search, ShieldCheck, Wallet, ArrowUpRight, Check, X, User as UserIcon, Edit3, Camera, Upload, Sparkles, ArrowRight, AtSign, Loader2, Mail, Lock, Eye, EyeOff, Calendar, MapPin, Truck, CreditCard, ExternalLink, PauseCircle, PlayCircle, Trash2
} from 'lucide-react';
import axios from 'axios';

const LISTING_CATEGORIES = [
  'Photography',
  'Power tools',
  'Generators',
  'Construction',
  'Audio / AV',
  'Tech'
];

const ACTIVE_BOOKING_STATUSES = new Set([
  'requested',
  'approved',
  'escrow_paid',
  'active',
  'pending_return',
  'disputed'
]);

const getPersonName = (p) =>
  [p?.firstName, p?.middleName, p?.lastName].filter(Boolean).join(' ') || 'User';

const formatCompactAmount = (amount) => {
  const num = Number(amount) || 0;
  const abs = Math.abs(num);
  const sign = num < 0 ? '-' : '';
  const trim = (val) => parseFloat(val.toFixed(2)).toString();
  if (abs >= 1_000_000_000) return `${sign}${trim(abs / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${sign}${trim(abs / 1_000_000)}M`;
  if (abs >= 1_000) return `${sign}${trim(abs / 1_000)}K`;
  return `${sign}${Math.round(abs).toLocaleString()}`;
};

const parseAmountInput = (raw) => {
  if (raw === null || raw === undefined) return 0;
  const cleaned = String(raw).trim().toLowerCase().replace(/,/g, '').replace(/^rs\.?\s*/i, '');
  const match = cleaned.match(/^(\d+(?:\.\d+)?)\s*([kmb])?$/);
  if (!match) return 0;
  const base = parseFloat(match[1]);
  const unit = match[2];
  const multiplier = unit === 'b' ? 1_000_000_000 : unit === 'm' ? 1_000_000 : unit === 'k' ? 1_000 : 1;
  return Math.round(base * multiplier);
};

const Dashboard = () => {
  const { user, login } = useContext(AuthContext);
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const handleTabChange = (tabName) => {
    setSearchParams({ tab: tabName });
  };

  const [recentActivities, setRecentActivities] = useState([]);
  const [userListings, setUserListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [selectedListing, setSelectedListing] = useState(null);
  const [listingActiveImageIdx, setListingActiveImageIdx] = useState(0);
  const [isEditingListing, setIsEditingListing] = useState(false);
  const [editListingForm, setEditListingForm] = useState({
    title: '',
    category: 'Photography',
    description: '',
    location: '',
    dailyRate: '',
    weeklyRate: '',
    securityDeposit: ''
  });
  const [listingActionLoading, setListingActionLoading] = useState(false);
  const [listingFeedback, setListingFeedback] = useState('');
  const [listingError, setListingError] = useState('');
  const [confirmDeleteListing, setConfirmDeleteListing] = useState(false);
  const [reviewsData, setReviewsData] = useState({ received: [], posted: [] });
  const [reviewsSubTab, setReviewsSubTab] = useState('received'); // 'received' | 'posted'

  // Escrow Recharge Modal state
  const [showRechargeModal, setShowRechargeModal] = useState(false);
  const [rechargeAmount, setRechargeAmount] = useState('5K');
  const [rechargeMethod, setRechargeMethod] = useState('jazzcash'); // 'jazzcash', 'easypaisa', 'card'
  const [rechargeSuccess, setRechargeSuccess] = useState(false);
  const [rechargeError, setRechargeError] = useState('');

  // Edit Profile Modal state
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [editFirstName, setEditFirstName] = useState('');
  const [editMiddleName, setEditMiddleName] = useState('');
  const [editLastName, setEditLastName] = useState('');
  const [editUsername, setEditUsername] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [usernameStatus, setUsernameStatus] = useState({ state: 'idle', message: '' }); // 'idle' | 'checking' | 'available' | 'taken' | 'invalid'
  const [profileError, setProfileError] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAge, setEditAge] = useState('');
  const [editGender, setEditGender] = useState('Male');
  const [editAddress, setEditAddress] = useState('');
  const [editAvatar, setEditAvatar] = useState('');
  const [avatarType, setAvatarType] = useState('preset'); // 'preset' or 'upload'
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [editPublicSettings, setEditPublicSettings] = useState({
    showEmail: false,
    showPhone: false,
    showAddress: false,
    showAge: false,
    showGender: false
  });

  const characterAvatars = [
    { label: 'Avatar 1', url: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80' },
    { label: 'Avatar 2', url: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80' },
    { label: 'Avatar 3', url: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=400&q=80' },
    { label: 'Avatar 4', url: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80' },
    { label: 'Avatar 5', url: 'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?auto=format&fit=crop&w=400&q=80' },
    { label: 'Avatar 6', url: 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=400&q=80' }
  ];

  const fullName = [user?.firstName, user?.middleName, user?.lastName].filter(Boolean).join(' ') || 'User';

  useEffect(() => {
    if (user) {
      setEditFirstName(user.firstName || '');
      setEditMiddleName(user.middleName || '');
      setEditLastName(user.lastName || '');
      setEditUsername(user.username || '');
      setEditEmail(user.email || '');
      setEditPhone(user.phone || '');
      setEditAge(user.age || '');
      setEditGender(user.gender || 'Male');
      setEditAddress(user.address || '');
      setEditAvatar(user.avatar || '');
      setEditPublicSettings({
        showEmail: Boolean(user.publicProfileSettings?.showEmail),
        showPhone: Boolean(user.publicProfileSettings?.showPhone),
        showAddress: Boolean(user.publicProfileSettings?.showAddress),
        showAge: Boolean(user.publicProfileSettings?.showAge),
        showGender: Boolean(user.publicProfileSettings?.showGender)
      });
    }
  }, [user]);

  // Debounced live username availability check
  useEffect(() => {
    if (!showProfileModal) return;

    const clean = editUsername.trim().toLowerCase().replace(/^@+/, '');
    if (!clean) {
      setUsernameStatus({ state: 'idle', message: '' });
      return;
    }

    if (!/^[a-z0-9._]{3,20}$/.test(clean)) {
      setUsernameStatus({
        state: 'invalid',
        message: '3–20 chars: lowercase letters, numbers, dots, or underscores'
      });
      return;
    }

    if (user?.username && clean === user.username.toLowerCase()) {
      setUsernameStatus({ state: 'available', message: 'Current username' });
      return;
    }

    setUsernameStatus({ state: 'checking', message: 'Checking availability...' });
    const timer = setTimeout(async () => {
      try {
        const userId = user?._id || user?.id || '';
        const res = await axios.get('/api/auth/check-username', {
          params: { username: clean, excludeUserId: userId }
        });
        if (!res.data.valid) {
          setUsernameStatus({ state: 'invalid', message: res.data.message });
        } else if (res.data.available) {
          setUsernameStatus({ state: 'available', message: res.data.message });
        } else {
          setUsernameStatus({ state: 'taken', message: res.data.message });
        }
      } catch (err) {
        setUsernameStatus({ state: 'idle', message: '' });
      }
    }, 350);

    return () => clearTimeout(timer);
  }, [editUsername, showProfileModal, user]);

  useEffect(() => {
    const fetchUserData = async () => {
      if (!user?.id && !user?._id) {
        setLoading(false);
        return;
      }
      const userId = user._id || user.id;

      try {
        const [bookingsRes, listingsRes, profileRes, reviewsRes] = await Promise.all([
          axios.get(`/api/bookings/user/${userId}`).catch(() => ({ data: [] })),
          axios.get(`/api/equipment?owner=${userId}`).catch(() => ({ data: [] })),
          axios.get(`/api/users/${userId}/public`).catch(() => ({ data: null })),
          axios.get(`/api/reviews/user/${userId}`).catch(() => ({ data: { received: [], posted: [] } }))
        ]);

        if (Array.isArray(bookingsRes.data)) {
          setRecentActivities(bookingsRes.data);
        }
        if (Array.isArray(listingsRes.data)) {
          setUserListings(listingsRes.data);
        }
        if (reviewsRes.data) {
          setReviewsData({
            received: Array.isArray(reviewsRes.data.received) ? reviewsRes.data.received : [],
            posted: Array.isArray(reviewsRes.data.posted) ? reviewsRes.data.posted : []
          });
        }
        if (profileRes.data?.profile && typeof profileRes.data.profile.isVerified === 'boolean') {
          const p = profileRes.data.profile;
          if (
            p.isVerified !== Boolean(user.isVerified) ||
            (p.avgRating || 0) !== (user.avgRating || 0) ||
            (p.totalRentals || 0) !== (user.totalRentals || 0)
          ) {
            login(
              { ...user, isVerified: p.isVerified, avgRating: p.avgRating, totalRentals: p.totalRentals },
              localStorage.getItem('rentedge_token') || 'demo_token'
            );
          }
        }
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchUserData();
  }, [user]);

  const activeRentalsCount = recentActivities.filter(a => a.status === 'active' || a.status === 'Active' || a.status === 'approved').length;
  const escrowBalance = user?.escrowBalance || 0;
  const totalEarned = user?.totalEarned || 0;

  const postedBookingIds = new Set(
    reviewsData.posted.map((r) => String(r.booking?._id || r.booking || ''))
  );
  const pendingReviewOrders = recentActivities.filter((ord) => {
    const orderId = String(ord._id || '');
    return orderId && ord.status !== 'cancelled' && !postedBookingIds.has(orderId);
  });
  const totalReviewsCount = reviewsData.received.length + reviewsData.posted.length;
  const receivedAvgRating = reviewsData.received.length > 0
    ? Number(
        (reviewsData.received.reduce((sum, r) => sum + (r.overallRating || 0), 0) / reviewsData.received.length).toFixed(1)
      )
    : 0;

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setEditAvatar(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const isEmailChanged = editEmail.trim().toLowerCase() !== (user?.email || '').trim().toLowerCase();
  const isPasswordChanged = newPassword.length > 0;
  const requiresCurrentPassword = isEmailChanged || isPasswordChanged;

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setProfileError('');

    if (usernameStatus.state === 'taken' || usernameStatus.state === 'invalid' || usernameStatus.state === 'checking') {
      setProfileError(usernameStatus.message || 'Please choose a valid, available username.');
      return;
    }

    if (isPasswordChanged && newPassword !== confirmPassword) {
      setProfileError('New password and confirm password do not match.');
      return;
    }

    if (requiresCurrentPassword && !currentPassword) {
      setProfileError('Please enter your current password to confirm email or password changes.');
      return;
    }

    const userId = user._id || user.id;
    const cleanUsername = editUsername.trim().toLowerCase().replace(/^@+/, '');

    try {
      const payload = {
        firstName: editFirstName.trim(),
        middleName: editMiddleName.trim(),
        lastName: editLastName.trim(),
        username: cleanUsername,
        email: editEmail.trim().toLowerCase(),
        phone: editPhone,
        age: editAge ? parseInt(editAge, 10) : null,
        gender: editGender,
        address: editAddress,
        avatar: editAvatar,
        publicProfileSettings: editPublicSettings
      };

      if (requiresCurrentPassword) {
        payload.currentPassword = currentPassword;
      }
      if (isPasswordChanged) {
        payload.newPassword = newPassword;
      }

      const res = await axios.put(`/api/auth/profile/${userId}`, payload);

      if (res.data?.user) {
        login(res.data.user, localStorage.getItem('rentedge_token') || 'demo_token');
      }

      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        setShowProfileModal(false);
      }, 1200);
    } catch (err) {
      setProfileError(err.response?.data?.message || 'Failed to update profile. Please try again.');
    }
  };

  const parsedRechargeAmount = parseAmountInput(rechargeAmount);

  // Handle Escrow Recharge submit
  const handleRechargeSubmit = (e) => {
    e.preventDefault();
    const addedAmount = parseAmountInput(rechargeAmount);
    if (!addedAmount || addedAmount < 500) {
      setRechargeError('Please enter at least Rs 500 (e.g. 500, 5K, 1.5M, 1B).');
      return;
    }

    setRechargeError('');
    const updatedBalance = escrowBalance + addedAmount;

    const updatedUser = {
      ...user,
      escrowBalance: updatedBalance
    };

    login(updatedUser, localStorage.getItem('rentedge_token') || 'demo_token');
    setRechargeSuccess(true);

    setTimeout(() => {
      setRechargeSuccess(false);
      setShowRechargeModal(false);
    }, 1800);
  };

  // Listing management modal helpers
  const getListingBookingStats = (equipmentId) => {
    const eqIdStr = String(equipmentId || '');
    const matching = recentActivities.filter((act) => {
      const actEqId = String(act.equipment?._id || act.equipment || '');
      return actEqId && actEqId === eqIdStr;
    });
    const activeCount = matching.filter((act) => ACTIVE_BOOKING_STATUSES.has(act.status)).length;
    const totalRevenue = matching
      .filter((act) => act.status !== 'cancelled')
      .reduce((sum, act) => sum + (Number(act.subtotal ?? act.totalAmount) || 0), 0);
    return {
      totalBookings: matching.length,
      activeCount,
      totalRevenue
    };
  };

  const openListingModal = (item) => {
    setSelectedListing(item);
    setListingActiveImageIdx(0);
    setIsEditingListing(false);
    setConfirmDeleteListing(false);
    setListingError('');
    setListingFeedback('');
  };

  const closeListingModal = () => {
    setSelectedListing(null);
    setIsEditingListing(false);
    setConfirmDeleteListing(false);
    setListingError('');
    setListingFeedback('');
  };

  const startEditListing = () => {
    if (!selectedListing) return;
    setEditListingForm({
      title: selectedListing.title || '',
      category: LISTING_CATEGORIES.includes(selectedListing.category) ? selectedListing.category : 'Photography',
      description: selectedListing.description || '',
      location: selectedListing.location?.address || selectedListing.location?.city || '',
      dailyRate: String(selectedListing.dailyRate ?? ''),
      weeklyRate: String(selectedListing.weeklyRate ?? ''),
      securityDeposit: String(selectedListing.securityDeposit ?? 0)
    });
    setConfirmDeleteListing(false);
    setListingError('');
    setListingFeedback('');
    setIsEditingListing(true);
  };

  const handleSaveListingEdit = async (e) => {
    e.preventDefault();
    if (!selectedListing || listingActionLoading) return;

    setListingError('');
    setListingFeedback('');
    setListingActionLoading(true);
    try {
      const res = await axios.put(`/api/equipment/${selectedListing._id}`, {
        title: editListingForm.title,
        category: editListingForm.category,
        description: editListingForm.description,
        location: editListingForm.location,
        dailyRate: Number(editListingForm.dailyRate),
        weeklyRate: Number(editListingForm.weeklyRate),
        securityDeposit: Number(editListingForm.securityDeposit || 0)
      });
      const updated = res.data?.equipment;
      if (updated) {
        setUserListings((prev) => prev.map((it) => (it._id === updated._id ? updated : it)));
        setSelectedListing(updated);
      }
      setIsEditingListing(false);
      setListingFeedback('Listing updated successfully.');
    } catch (err) {
      setListingError(err.response?.data?.message || 'Failed to update listing. Please try again.');
    } finally {
      setListingActionLoading(false);
    }
  };

  const handleTogglePauseListing = async () => {
    if (!selectedListing || listingActionLoading) return;

    setListingError('');
    setListingFeedback('');
    setConfirmDeleteListing(false);
    setListingActionLoading(true);
    try {
      const res = await axios.put(`/api/equipment/${selectedListing._id}/pause`, {
        isPaused: !selectedListing.isPaused
      });
      const updated = res.data?.equipment;
      if (updated) {
        setUserListings((prev) => prev.map((it) => (it._id === updated._id ? updated : it)));
        setSelectedListing(updated);
      }
      setListingFeedback(
        res.data?.message ||
          (!selectedListing.isPaused ? 'Listing paused.' : 'Listing is active again.')
      );
    } catch (err) {
      setListingError(err.response?.data?.message || 'Failed to update listing status.');
    } finally {
      setListingActionLoading(false);
    }
  };

  const handleDeleteListing = async () => {
    if (!selectedListing || listingActionLoading) return;

    setListingError('');
    setListingFeedback('');
    setListingActionLoading(true);
    try {
      await axios.delete(`/api/equipment/${selectedListing._id}`);
      const deletedId = selectedListing._id;
      setUserListings((prev) => prev.filter((it) => it._id !== deletedId));
      closeListingModal();
    } catch (err) {
      setConfirmDeleteListing(false);
      setListingError(err.response?.data?.message || 'Failed to delete listing.');
    } finally {
      setListingActionLoading(false);
    }
  };

  return (
    <div className="w-full px-3 sm:px-5 py-3 sm:py-4">
      <div className="bg-white rounded-3xl border border-gray-200 overflow-hidden shadow-sm flex flex-col md:flex-row min-h-[calc(100vh-100px)]">
        
        {/* Left Sidebar (Compact horizontal tabs on mobile, fixed vertical sidebar on md+) */}
        <div className="w-full md:w-[290px] lg:w-[320px] shrink-0 p-4 md:p-6 border-b md:border-b-0 md:border-r border-gray-200 bg-gray-50/50 space-y-4 md:space-y-6">
          
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm overflow-hidden border border-gray-900 shrink-0">
                {user?.avatar ? (
                  <img src={user.avatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span>{user?.firstName?.[0] || 'U'}{user?.lastName?.[0] || ''}</span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-gray-900 truncate">{fullName}</h3>
                {user?.username && (
                  <p className="text-[11px] text-indigo-600 font-semibold truncate">@{user.username}</p>
                )}
                {user?.isVerified ? (
                  <span className="inline-block mt-0.5 text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-semibold">
                    Verified ✓
                  </span>
                ) : (
                  <span className="inline-block mt-0.5 text-[10px] text-gray-600 bg-gray-200/80 px-2 py-0.5 rounded-full font-semibold">
                    Unverified
                  </span>
                )}
              </div>
            </div>

            {/* Mobile Compact Wallet Pill */}
            <button
              type="button"
              onClick={() => {
                setRechargeError('');
                setShowRechargeModal(true);
              }}
              className="md:hidden shrink-0 inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-[11px] font-bold shadow-xs"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Rs {formatCompactAmount(escrowBalance)}</span>
            </button>
          </div>

          <nav className="flex md:flex-col gap-1.5 md:gap-1 overflow-x-auto md:overflow-visible pb-1 md:pb-0 text-xs font-medium text-gray-600">
            <button
              onClick={() => handleTabChange('overview')}
              className={`shrink-0 md:w-full flex items-center gap-2 md:gap-2.5 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'overview' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" /> Overview
            </button>
            <button
              onClick={() => handleTabChange('rentals')}
              className={`shrink-0 md:w-full flex items-center gap-2 md:gap-2.5 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'rentals' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <ShoppingBag className="w-4 h-4" /> My rentals ({recentActivities.length})
            </button>
            <button
              onClick={() => handleTabChange('listings')}
              className={`shrink-0 md:w-full flex items-center gap-2 md:gap-2.5 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'listings' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <List className="w-4 h-4" /> My listings ({userListings.length})
            </button>
            <button
              onClick={() => handleTabChange('reviews')}
              className={`shrink-0 md:w-full flex items-center justify-between gap-2 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'reviews' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2 md:gap-2.5">
                <Star className="w-4 h-4" /> Reviews ({totalReviewsCount})
              </span>
              {pendingReviewOrders.length > 0 && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    activeTab === 'reviews'
                      ? 'bg-amber-400 text-gray-900'
                      : 'bg-amber-100 text-amber-800 border border-amber-200'
                  }`}
                >
                  {pendingReviewOrders.length} pending
                </span>
              )}
            </button>
            <button
              onClick={() => handleTabChange('earnings')}
              className={`shrink-0 md:w-full flex items-center gap-2 md:gap-2.5 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'earnings' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <DollarSign className="w-4 h-4" /> Earnings
            </button>
            <button
              onClick={() => handleTabChange('settings')}
              className={`shrink-0 md:w-full flex items-center gap-2 md:gap-2.5 px-3.5 py-2 md:py-2.5 rounded-xl whitespace-nowrap transition-all ${
                activeTab === 'settings' ? 'bg-gray-900 text-white font-semibold shadow-sm' : 'bg-white md:bg-transparent border border-gray-200 md:border-transparent hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <Settings className="w-4 h-4" /> Settings
            </button>
          </nav>

          {/* Desktop Escrow Balance Widget */}
          <div className="hidden md:block bg-indigo-50/80 border border-indigo-100 p-4 rounded-2xl text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] text-indigo-700 font-medium flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-indigo-600" />
                Escrow Wallet
              </span>
              <span className="text-[9px] bg-indigo-200/60 text-indigo-800 font-bold px-1.5 py-0.5 rounded">
                🔒 Protected
              </span>
            </div>
            <p
              title={`Rs ${escrowBalance.toLocaleString()}`}
              className="text-xl font-bold text-indigo-950"
            >
              Rs {formatCompactAmount(escrowBalance)}
            </p>
            <p className="text-[10px] text-indigo-600 leading-tight">
              Held safely until rental completion.
            </p>

            <button
              onClick={() => {
                setRechargeError('');
                setShowRechargeModal(true);
              }}
              className="w-full mt-2 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl transition-all shadow-xs flex items-center justify-center gap-1.5"
            >
              <Wallet className="w-3.5 h-3.5" />
              <span>Recharge Wallet</span>
            </button>
          </div>

        </div>

        {/* Right Main Panel */}
        <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 space-y-6">
          
          {/* TAB 1: OVERVIEW TAB */}
          {activeTab === 'overview' && (
            <>
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-xl font-bold text-gray-900">Welcome, {user?.firstName || 'User'}</h1>
                  <p className="text-xs text-gray-500">Welcome to your RentEdge activity portal</p>
                </div>
                <div className="flex items-center gap-2">
                  <Link
                    to="/list-equipment"
                    className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <PlusCircle className="w-3.5 h-3.5" />
                    <span>List Gear</span>
                  </Link>
                </div>
              </div>

              {/* Top 3 Metric Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Active rentals</span>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{activeRentalsCount}</p>
                </div>

                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Total earned</span>
                  <p className="text-2xl font-bold text-gray-900 mt-1">Rs {totalEarned.toLocaleString()}</p>
                </div>

                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Community rating</span>
                  <div className="mt-2">
                    {user?.totalRentals && user.totalRentals > 0 && user.avgRating > 0 ? (
                      <p className="text-2xl font-bold text-gray-900 flex items-center gap-1">
                        <span>{user.avgRating}</span>
                        <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                      </p>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-800 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200 shadow-2xs">
                        New Member ✨
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Recent Activity List / Empty State */}
              <div className="space-y-3 pt-4">
                <h3 className="font-bold text-xs text-gray-900">Recent activity</h3>

                {recentActivities.length > 0 ? (
                  <div className="space-y-2">
                    {recentActivities.map((act) => {
                      const currentUserId = String(user?._id || user?.id || '');
                      const isOwnerView = String(act.owner?._id || act.owner || '') === currentUserId;
                      return (
                        <div
                          key={act._id || act.id}
                          onClick={() => setSelectedOrder(act)}
                          className="p-3.5 bg-white border border-gray-200 hover:border-gray-400 hover:shadow-sm rounded-2xl flex items-center justify-between gap-3 transition-all cursor-pointer group"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center font-bold text-lg overflow-hidden shrink-0 border border-gray-200">
                              {act.equipment?.images?.[0] ? (
                                <img src={act.equipment.images[0]} alt={act.equipment.title} className="w-full h-full object-cover" />
                              ) : (
                                <span>{act.equipment?.icon || '📷'}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <h4 className="font-semibold text-xs text-gray-900 truncate group-hover:underline">
                                {act.equipment?.title || act.title || 'Rental Item'}
                              </h4>
                              <p className="text-[11px] text-gray-500 truncate mt-0.5">
                                {isOwnerView ? (
                                  <>
                                    Renter: <span className="font-semibold text-gray-800">{getPersonName(act.renter)}</span>
                                    {act.renter?.username && <span className="text-indigo-600 font-semibold"> @{act.renter.username}</span>}
                                  </>
                                ) : (
                                  <>
                                    Owner: <span className="font-semibold text-gray-800">{getPersonName(act.owner)}</span>
                                    {act.owner?.username && <span className="text-indigo-600 font-semibold"> @{act.owner.username}</span>}
                                  </>
                                )}
                              </p>
                              <p className="text-[10px] text-gray-400 mt-0.5">
                                {act.startDate ? `${new Date(act.startDate).toLocaleDateString()} – ${new Date(act.endDate).toLocaleDateString()}` : act.dates}
                                {' · '}Rs {(act.totalAmount || 0).toLocaleString()}
                              </p>
                            </div>
                          </div>

                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                              {(act.status || 'Active').replace(/_/g, ' ')}
                            </span>
                            <span className="text-[10px] text-gray-400 group-hover:text-gray-700 font-medium">
                              View order →
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-3">
                    <div className="w-12 h-12 rounded-full bg-gray-200/80 text-gray-500 flex items-center justify-center mx-auto">
                      <ShoppingBag className="w-5 h-5 text-gray-400" />
                    </div>
                    <div>
                      <h4 className="font-bold text-xs text-gray-900">No active rentals or activities yet</h4>
                      <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
                        You haven't rented any equipment or received rental requests yet. Explore the marketplace to rent gear!
                      </p>
                    </div>
                    <div className="pt-2">
                      <Link
                        to="/home"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-xs transition-all"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>Explore Marketplace</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* TAB 2: MY RENTALS TAB */}
          {activeTab === 'rentals' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">My Rentals & Bookings</h2>
                <p className="text-xs text-gray-500">Click any order card to view full booking, owner, and escrow details</p>
              </div>

              {recentActivities.length > 0 ? (
                <div className="space-y-3">
                  {recentActivities.map((act) => {
                    const currentUserId = String(user?._id || user?.id || '');
                    const isOwnerView = String(act.owner?._id || act.owner || '') === currentUserId;
                    return (
                      <div
                        key={act._id || act.id}
                        onClick={() => setSelectedOrder(act)}
                        className="p-4 bg-white border border-gray-200 hover:border-gray-400 hover:shadow-sm rounded-2xl flex items-center justify-between gap-4 transition-all cursor-pointer group"
                      >
                        <div className="flex items-center gap-3.5 min-w-0">
                          <div className="w-14 h-14 rounded-xl bg-gray-100 flex items-center justify-center text-xl overflow-hidden shrink-0 border border-gray-200">
                            {act.equipment?.images?.[0] ? (
                              <img src={act.equipment.images[0]} alt={act.equipment.title} className="w-full h-full object-cover" />
                            ) : (
                              <span>{act.equipment?.icon || '📷'}</span>
                            )}
                          </div>
                          <div className="min-w-0">
                            <h4 className="font-bold text-xs sm:text-sm text-gray-900 truncate group-hover:underline">
                              {act.equipment?.title || act.title || 'Equipment Item'}
                            </h4>
                            <p className="text-[11px] text-gray-600 mt-0.5 truncate">
                              {isOwnerView ? (
                                <>
                                  Rented by{' '}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (act.renter?._id) navigate(`/user/${act.renter._id}`);
                                    }}
                                    className="font-semibold text-gray-900 hover:underline"
                                  >
                                    {getPersonName(act.renter)}
                                  </button>
                                  {act.renter?.username && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (act.renter?._id) navigate(`/user/${act.renter._id}`);
                                      }}
                                      className="text-indigo-600 font-semibold hover:underline ml-1"
                                    >
                                      @{act.renter.username}
                                    </button>
                                  )}
                                </>
                              ) : (
                                <>
                                  Owner:{' '}
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      if (act.owner?._id) navigate(`/user/${act.owner._id}`);
                                    }}
                                    className="font-semibold text-gray-900 hover:underline"
                                  >
                                    {getPersonName(act.owner)}
                                  </button>
                                  {act.owner?.username && (
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        if (act.owner?._id) navigate(`/user/${act.owner._id}`);
                                      }}
                                      className="text-indigo-600 font-semibold hover:underline ml-1"
                                    >
                                      @{act.owner.username}
                                    </button>
                                  )}
                                </>
                              )}
                            </p>
                            <p className="text-[11px] text-gray-500 mt-0.5">
                              Rs {(act.totalAmount || 0).toLocaleString()}
                              {' · '}
                              {act.startDate
                                ? `${new Date(act.startDate).toLocaleDateString()} – ${new Date(act.endDate).toLocaleDateString()}`
                                : `${act.totalDays || 1} day(s)`}
                              {act.escrowHeld ? ' · Escrow Held 🔒' : act.escrowReleased ? ' · Escrow Released ✓' : ''}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-col items-end gap-1.5 shrink-0">
                          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 capitalize">
                            {(act.status || 'Active').replace(/_/g, ' ')}
                          </span>
                          <span className="text-[11px] text-gray-400 group-hover:text-gray-900 font-semibold">
                            View details →
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-3">
                  <ShoppingBag className="w-8 h-8 text-gray-400 mx-auto" />
                  <h4 className="font-bold text-xs text-gray-900">You have no rentals active</h4>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">Browse cameras, generators, and tools available near you.</p>
                  <Link to="/home" className="inline-block px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-semibold">
                    Browse Marketplace
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MY LISTINGS TAB */}
          {activeTab === 'listings' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">My Equipment Listings</h2>
                  <p className="text-xs text-gray-500">Manage equipment you have listed for rent</p>
                </div>
                <Link to="/list-equipment" className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl flex items-center gap-1">
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>List New Equipment</span>
                </Link>
              </div>

              {userListings.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {userListings.map((item) => {
                    const stats = getListingBookingStats(item._id);
                    return (
                      <div
                        key={item._id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openListingModal(item)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            openListingModal(item);
                          }
                        }}
                        className="p-4 bg-white border border-gray-200 hover:border-gray-400 hover:shadow-sm rounded-2xl flex items-center gap-3.5 cursor-pointer transition-all group text-left"
                      >
                        <div className="w-16 h-16 bg-gray-100 rounded-xl overflow-hidden shrink-0 flex items-center justify-center text-2xl relative">
                          {item.images?.[0] ? (
                            <img src={item.images[0]} alt={item.title} className="w-full h-full object-cover" />
                          ) : (
                            <span>{item.icon || '📷'}</span>
                          )}
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <h4 className="font-bold text-xs text-gray-900 truncate group-hover:text-black">
                            {item.title}
                          </h4>
                          <p className="text-[11px] text-gray-500">
                            Rs {Number(item.dailyRate || 0).toLocaleString()} / day · {item.category}
                          </p>
                          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                            {item.isPaused ? (
                              <span className="text-[10px] text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full font-semibold">
                                Paused
                              </span>
                            ) : (
                              <span className="text-[10px] text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full font-semibold">
                                Active Listing
                              </span>
                            )}
                            {stats.activeCount > 0 && (
                              <span className="text-[10px] text-indigo-700 bg-indigo-50 border border-indigo-200 px-2 py-0.5 rounded-full font-semibold">
                                {stats.activeCount} Active Rental{stats.activeCount > 1 ? 's' : ''}
                              </span>
                            )}
                          </div>
                        </div>
                        <span className="text-[11px] text-gray-400 group-hover:text-gray-900 font-semibold shrink-0">
                          Manage →
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="p-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-3">
                  <List className="w-8 h-8 text-gray-400 mx-auto" />
                  <h4 className="font-bold text-xs text-gray-900">No equipment listed yet</h4>
                  <p className="text-xs text-gray-500 max-w-sm mx-auto">Turn your idle gear into passive income by listing it on RentEdge.</p>
                  <Link to="/list-equipment" className="inline-block px-4 py-2 bg-gray-900 text-white rounded-xl text-xs font-semibold">
                    List Your First Gear
                  </Link>
                </div>
              )}
            </div>
          )}

          {/* TAB: REVIEWS TAB */}
          {activeTab === 'reviews' && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Reviews & Reputation</h2>
                <p className="text-xs text-gray-500">
                  Track permanent reviews you received from the community and reviews you posted
                </p>
              </div>

              {/* Summary Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Average Rating</span>
                  {receivedAvgRating > 0 ? (
                    <p className="text-2xl font-bold text-gray-900 mt-1 flex items-center gap-1.5">
                      <span>{receivedAvgRating}</span>
                      <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
                    </p>
                  ) : (
                    <p className="text-xs font-semibold text-gray-500 mt-2">No ratings yet</p>
                  )}
                </div>

                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Reviews Received</span>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{reviewsData.received.length}</p>
                </div>

                <div className="bg-[#F5F5F3] p-4 rounded-2xl border border-gray-200/80">
                  <span className="text-xs text-gray-500 font-medium">Reviews Posted</span>
                  <p className="text-2xl font-bold text-gray-900 mt-1">{reviewsData.posted.length}</p>
                </div>
              </div>

              {/* Pending Reviews Reminder Banner */}
              {pendingReviewOrders.length > 0 && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Star className="w-4 h-4 fill-amber-400 text-amber-500 shrink-0" />
                      <div>
                        <h3 className="text-xs font-bold text-amber-950">
                          Pending Reviews ({pendingReviewOrders.length})
                        </h3>
                        <p className="text-[11px] text-amber-800">
                          Share permanent feedback for your recent rentals — both renters and owners can rate each other.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    {pendingReviewOrders.map((ord) => {
                      const currentUserId = String(user?._id || user?.id || '');
                      const isOwnerView = String(ord.owner?._id || ord.owner || '') === currentUserId;
                      const target = isOwnerView ? ord.renter : ord.owner;
                      return (
                        <div
                          key={ord._id}
                          className="bg-white border border-amber-200/80 rounded-xl p-3 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <div className="w-10 h-10 rounded-xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center text-base">
                              {ord.equipment?.images?.[0] ? (
                                <img src={ord.equipment.images[0]} alt={ord.equipment.title} className="w-full h-full object-cover" />
                              ) : (
                                <span>{ord.equipment?.icon || '📷'}</span>
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-gray-900 truncate">
                                {ord.equipment?.title || 'Equipment Rental'}
                              </p>
                              <p className="text-[11px] text-gray-500 truncate">
                                Rate {isOwnerView ? 'Renter' : 'Owner'}:{' '}
                                <span className="font-semibold text-gray-800">{getPersonName(target)}</span>
                                {target?.username && (
                                  <span className="text-indigo-600 font-semibold"> @{target.username}</span>
                                )}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => navigate('/rating', { state: { booking: ord, equipment: ord.equipment } })}
                            className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white text-[11px] font-semibold rounded-xl flex items-center gap-1.5 shadow-2xs transition-all shrink-0"
                          >
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            <span>Write Review</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Sub-tabs: Received | Posted */}
              <div className="flex items-center gap-2 border-b border-gray-200 text-xs font-semibold">
                <button
                  onClick={() => setReviewsSubTab('received')}
                  className={`pb-2.5 px-4 border-b-2 transition-all ${
                    reviewsSubTab === 'received'
                      ? 'border-gray-900 text-gray-900'
                      : 'border-transparent text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Reviews Received ({reviewsData.received.length})
                </button>
                <button
                  onClick={() => setReviewsSubTab('posted')}
                  className={`pb-2.5 px-4 border-b-2 transition-all ${
                    reviewsSubTab === 'posted'
                      ? 'border-gray-900 text-gray-900'
                      : 'border-transparent text-gray-500 hover:text-gray-900'
                  }`}
                >
                  Reviews Posted ({reviewsData.posted.length})
                </button>
              </div>

              {/* Sub-tab Content */}
              {(() => {
                const list = reviewsSubTab === 'received' ? reviewsData.received : reviewsData.posted;
                if (list.length === 0) {
                  return (
                    <div className="p-10 text-center bg-gray-50 rounded-2xl border border-dashed border-gray-200 space-y-2">
                      <Star className="w-8 h-8 text-gray-300 mx-auto" />
                      <h4 className="font-bold text-xs text-gray-900">
                        {reviewsSubTab === 'received' ? 'No reviews received yet' : 'You haven\'t posted any reviews yet'}
                      </h4>
                      <p className="text-xs text-gray-500 max-w-sm mx-auto">
                        {reviewsSubTab === 'received'
                          ? 'When renters or owners leave reviews on your orders, they will appear here.'
                          : 'Reviews you submit after renting or lending equipment will appear here permanently.'}
                      </p>
                    </div>
                  );
                }

                return (
                  <div className="space-y-3">
                    {list.map((rev) => {
                      const person = reviewsSubTab === 'received' ? rev.reviewer : rev.reviewee;
                      const personLabel = reviewsSubTab === 'received' ? 'From' : 'To';
                      return (
                        <div
                          key={rev._id}
                          className="p-4 bg-white border border-gray-200 rounded-2xl space-y-3 shadow-2xs"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <Link
                              to={person?._id ? `/user/${person._id}` : '#'}
                              className="flex items-center gap-3 group min-w-0"
                            >
                              <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                                {person?.avatar ? (
                                  <img src={person.avatar} alt={getPersonName(person)} className="w-full h-full object-cover" />
                                ) : (
                                  <span>{person?.firstName?.[0] || 'U'}{person?.lastName?.[0] || ''}</span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                                  {personLabel}
                                </span>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="text-xs font-bold text-gray-900 group-hover:underline truncate">
                                    {getPersonName(person)}
                                  </span>
                                  {person?.username && (
                                    <span className="text-[11px] font-semibold text-indigo-600">
                                      @{person.username}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </Link>

                            <div className="text-right shrink-0">
                              <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-bold text-amber-700">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                <span>{rev.overallRating} / 5</span>
                              </div>
                              {rev.createdAt && (
                                <p className="text-[10px] text-gray-400 mt-1">
                                  {new Date(rev.createdAt).toLocaleDateString()}
                                </p>
                              )}
                            </div>
                          </div>

                          {rev.equipment && (
                            <Link
                              to={`/equipment/${rev.equipment._id}`}
                              className="inline-flex items-center gap-1.5 text-[11px] bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium px-3 py-1 rounded-full transition-colors"
                            >
                              <span>{rev.equipment.icon || '📷'}</span>
                              <span>{rev.equipment.title}</span>
                            </Link>
                          )}

                          <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                            {rev.comment}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 4: EARNINGS TAB */}
          {activeTab === 'earnings' && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold text-gray-900">Escrow Earnings & Wallet</h2>
                <p className="text-xs text-gray-500">View payout ledger and escrow protected funds</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="p-5 bg-indigo-50/80 border border-indigo-100 rounded-2xl space-y-1">
                  <span className="text-xs text-indigo-700 font-semibold">Escrow Wallet Balance</span>
                  <p title={`Rs ${escrowBalance.toLocaleString()}`} className="text-2xl font-bold text-indigo-950">
                    Rs {formatCompactAmount(escrowBalance)}
                  </p>
                  <p className="text-[10px] text-indigo-600">Available for rentals or instant withdrawal</p>
                </div>
                <div className="p-5 bg-emerald-50/80 border border-emerald-100 rounded-2xl space-y-1">
                  <span className="text-xs text-emerald-700 font-semibold">Lifetime Rental Revenue</span>
                  <p title={`Rs ${totalEarned.toLocaleString()}`} className="text-2xl font-bold text-emerald-950">
                    Rs {formatCompactAmount(totalEarned)}
                  </p>
                  <p className="text-[10px] text-emerald-600">Total earned from completed rentals</p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 5: SETTINGS TAB */}
          {activeTab === 'settings' && (
            <div className="space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-gray-900">Account Profile & Security Settings</h2>
                  <p className="text-xs text-gray-500">Manage personal info, contact details, and address</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {(user?._id || user?.id) && (
                    <Link
                      to={`/user/${user._id || user.id}`}
                      className="px-3.5 py-2 bg-white hover:bg-gray-100 text-gray-800 border border-gray-200 text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-2xs transition-all"
                    >
                      <Eye className="w-3.5 h-3.5 text-gray-600" />
                      <span>View Public Profile</span>
                    </Link>
                  )}
                  <button
                    onClick={() => {
                      setProfileError('');
                      setEditEmail(user?.email || '');
                      setCurrentPassword('');
                      setNewPassword('');
                      setConfirmPassword('');
                      setShowProfileModal(true);
                    }}
                    className="px-3.5 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl flex items-center gap-1.5 shadow-sm transition-all"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>Edit Profile</span>
                  </button>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-2xl p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <span className="text-gray-400 font-medium">Full Name</span>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">{fullName}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Username</span>
                    <p className="font-bold text-indigo-600 text-sm mt-0.5">
                      {user?.username ? `@${user.username}` : <span className="text-gray-400 font-normal">Not set yet</span>}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Email Address</span>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.email}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Phone Number</span>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.phone || 'Not provided'}</p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Age & Gender</span>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">
                      {user?.age ? `${user.age} yrs` : 'Unspecified'} · {user?.gender || 'Unspecified'}
                    </p>
                  </div>
                  <div>
                    <span className="text-gray-400 font-medium">Residential Address</span>
                    <p className="font-bold text-gray-900 text-sm mt-0.5">{user?.address || 'No address saved yet'}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* RECHARGE ESCROW WALLET MODAL POPUP */}
      {showRechargeModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 border border-gray-100 relative">
            <button
              onClick={() => setShowRechargeModal(false)}
              className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-900">Recharge Escrow Wallet</h3>
                <p className="text-xs text-gray-500">Add funds for 1-click escrow rental bookings</p>
              </div>
            </div>

            {rechargeSuccess ? (
              <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm text-emerald-900">Wallet Recharged Successfully!</h4>
                <p className="text-xs text-emerald-700">
                  Added Rs {formatCompactAmount(parsedRechargeAmount)} to your Escrow Balance.
                </p>
              </div>
            ) : (
              <form onSubmit={handleRechargeSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="block text-gray-600 mb-1 font-medium">Recharge Amount (PKR)</label>
                  <div className="grid grid-cols-4 gap-2 mb-2">
                    {['2K', '5K', '10K', '50K'].map((preset) => (
                      <button
                        type="button"
                        key={preset}
                        onClick={() => {
                          setRechargeAmount(preset);
                          setRechargeError('');
                        }}
                        className={`py-2 rounded-xl font-bold border transition-all ${
                          parsedRechargeAmount === parseAmountInput(preset)
                            ? 'bg-indigo-600 text-white border-indigo-600'
                            : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        Rs {preset}
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    required
                    value={rechargeAmount}
                    onChange={(e) => {
                      setRechargeAmount(e.target.value);
                      setRechargeError('');
                    }}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-indigo-600 focus:outline-none"
                    placeholder="e.g. 5K, 25K, 1.5M, 1B"
                  />
                  {parsedRechargeAmount >= 500 && (
                    <p className="text-[11px] text-indigo-600 font-medium mt-1">
                      Amount: <span className="font-bold">Rs {formatCompactAmount(parsedRechargeAmount)}</span>
                    </p>
                  )}
                  {rechargeError && (
                    <p className="text-[11px] text-red-600 font-medium mt-1">{rechargeError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-gray-600 mb-1 font-medium">Payment Channel (Pakistan)</label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => setRechargeMethod('jazzcash')}
                      className={`p-2.5 rounded-xl font-semibold border text-center transition-all ${
                        rechargeMethod === 'jazzcash' ? 'bg-red-50 text-red-700 border-red-300 ring-2 ring-red-400' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <span>🔴 JazzCash</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRechargeMethod('easypaisa')}
                      className={`p-2.5 rounded-xl font-semibold border text-center transition-all ${
                        rechargeMethod === 'easypaisa' ? 'bg-emerald-50 text-emerald-700 border-emerald-300 ring-2 ring-emerald-400' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <span>🟢 EasyPaisa</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setRechargeMethod('card')}
                      className={`p-2.5 rounded-xl font-semibold border text-center transition-all ${
                        rechargeMethod === 'card' ? 'bg-indigo-50 text-indigo-700 border-indigo-300 ring-2 ring-indigo-400' : 'bg-gray-50 border-gray-200'
                      }`}
                    >
                      <span>💳 Debit/Credit</span>
                    </button>
                  </div>
                </div>

                <div className="p-3 bg-indigo-50/60 border border-indigo-100 rounded-xl text-[11px] text-indigo-900 leading-relaxed">
                  🔒 Funds held safely in RentEdge Escrow Protection. You can request instant refund back to your bank anytime.
                </div>

                <button
                  type="submit"
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                >
                  <span>Confirm Recharge (Rs {formatCompactAmount(parsedRechargeAmount)})</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </form>
            )}

          </div>
        </div>
      )}

      {/* EDIT PROFILE & AVATAR MODAL POPUP */}
      {showProfileModal && (
        <div className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 min-h-screen w-screen top-0 left-0 overflow-y-auto">
          <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 border border-gray-100 relative my-auto">
            
            <button
              onClick={() => setShowProfileModal(false)}
              className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-14 h-14 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xl overflow-hidden border-2 border-gray-900 shrink-0 shadow-md">
                {editAvatar ? (
                  <img src={editAvatar} alt="Avatar" className="w-full h-full object-cover" />
                ) : (
                  <span>{editFirstName?.[0] || 'U'}{editLastName?.[0] || ''}</span>
                )}
              </div>
              <div>
                <h3 className="font-bold text-lg text-gray-900">User Profile Settings</h3>
                <p className="text-xs text-gray-500">Update personal details, age, gender, address, and profile photo</p>
              </div>
            </div>

            {saveSuccess ? (
              <div className="p-6 bg-emerald-50 rounded-2xl border border-emerald-200 text-center space-y-2">
                <Check className="w-8 h-8 text-emerald-600 mx-auto" />
                <h4 className="font-bold text-sm text-emerald-900">Profile Updated Successfully!</h4>
              </div>
            ) : (
              <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
                
                {/* Avatar Selection Mode Toggle */}
                <div>
                  <label className="block text-gray-600 mb-1.5 font-medium">Profile Image Option</label>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <button
                      type="button"
                      onClick={() => setAvatarType('preset')}
                      className={`py-2 rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        avatarType === 'preset' ? 'bg-gray-900 text-white border-gray-900 shadow-sm' : 'bg-gray-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>Character Avatars</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAvatarType('upload')}
                      className={`py-2 rounded-xl font-semibold border flex items-center justify-center gap-1.5 transition-all ${
                        avatarType === 'upload' ? 'bg-gray-900 text-white border-gray-900 shadow-sm' : 'bg-gray-50 text-gray-700 border-gray-200'
                      }`}
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>Upload My Photo</span>
                    </button>
                  </div>

                  {avatarType === 'preset' ? (
                    <div className="grid grid-cols-6 gap-2 bg-gray-50 p-3 rounded-2xl border border-gray-200">
                      {characterAvatars.map((item, idx) => (
                        <button
                          type="button"
                          key={idx}
                          onClick={() => setEditAvatar(item.url)}
                          className={`w-11 h-11 rounded-full overflow-hidden border-2 transition-all mx-auto ${
                            editAvatar === item.url ? 'border-gray-900 scale-110 shadow-md ring-2 ring-gray-900/20' : 'border-transparent opacity-70 hover:opacity-100'
                          }`}
                        >
                          <img src={item.url} alt={item.label} className="w-full h-full object-cover" />
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-4 bg-gray-50 border border-dashed border-gray-300 rounded-2xl text-center space-y-2">
                      <input
                        type="file"
                        accept="image/*"
                        id="dashboard-avatar-upload"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <label
                        htmlFor="dashboard-avatar-upload"
                        className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-200 hover:border-gray-400 text-gray-800 rounded-xl font-semibold text-xs cursor-pointer shadow-2xs transition-all"
                      >
                        <Camera className="w-3.5 h-3.5 text-gray-600" />
                        <span>Choose Photo File</span>
                      </label>
                      <p className="text-[10px] text-gray-500">Supports JPG, PNG, WEBP from your device</p>
                    </div>
                  )}
                </div>

                {profileError && (
                  <div className="bg-red-50 text-red-600 text-xs p-3 rounded-xl border border-red-200 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{profileError}</span>
                  </div>
                )}

                {/* First Name, Middle Name (Optional), Last Name */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">First name</label>
                    <input
                      type="text"
                      required
                      value={editFirstName}
                      onChange={(e) => setEditFirstName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">
                      Middle name <span className="text-gray-400 font-normal">(optional)</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Optional"
                      value={editMiddleName}
                      onChange={(e) => setEditMiddleName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Last name</label>
                    <input
                      type="text"
                      required
                      value={editLastName}
                      onChange={(e) => setEditLastName(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Username with Live Availability Check */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-gray-600 font-medium">Username</label>
                    {usernameStatus.state === 'checking' && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                        <Loader2 className="w-3 h-3 animate-spin" /> Checking...
                      </span>
                    )}
                    {usernameStatus.state === 'available' && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                        <Check className="w-3 h-3" /> {usernameStatus.message}
                      </span>
                    )}
                    {(usernameStatus.state === 'taken' || usernameStatus.state === 'invalid') && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-red-600 font-semibold">
                        <X className="w-3 h-3" /> {usernameStatus.message}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <AtSign className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="e.g. shahid_khan"
                      value={editUsername}
                      onChange={(e) => setEditUsername(e.target.value.replace(/\s+/g, '').toLowerCase())}
                      className={`w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border rounded-xl focus:bg-white focus:outline-none transition-colors ${
                        usernameStatus.state === 'available'
                          ? 'border-emerald-400 focus:border-emerald-600'
                          : usernameStatus.state === 'taken' || usernameStatus.state === 'invalid'
                            ? 'border-red-400 focus:border-red-600'
                            : 'border-gray-200 focus:border-gray-900'
                      }`}
                    />
                  </div>
                  <p className="text-[10px] text-gray-400 mt-1">
                    Choose a unique handle (3–20 chars: letters, numbers, dots, underscores). You can also sign in using your username.
                  </p>
                </div>

                {/* Age & Gender */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Age</label>
                    <input
                      type="number"
                      min="18"
                      max="100"
                      placeholder="e.g. 25"
                      value={editAge}
                      onChange={(e) => setEditAge(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Gender</label>
                    <select
                      value={editGender}
                      onChange={(e) => setEditGender(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-medium"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                      <option value="Prefer not to say">Prefer not to say</option>
                    </select>
                  </div>
                </div>

                {/* Phone */}
                <div>
                  <label className="block text-gray-600 mb-1 font-medium">Phone Number (+92)</label>
                  <input
                    type="text"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                  />
                </div>

                {/* Address */}
                <div>
                  <label className="block text-gray-600 mb-1 font-medium">Residential / Delivery Address</label>
                  <input
                    type="text"
                    placeholder="House #, Street, Sector / Colony, City"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                  />
                </div>

                {/* Email & Password Security Section */}
                <div className="pt-3 border-t border-gray-200 space-y-3">
                  <div className="flex items-center gap-1.5 text-gray-900 font-bold text-xs">
                    <Lock className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Email & Password</span>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-gray-600 mb-1 font-medium">Email address</label>
                    <div className="relative">
                      <Mail className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        className="w-full pl-9 pr-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  {/* New Password & Confirm Password */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-600 mb-1 font-medium">
                        New password <span className="text-gray-400 font-normal">(optional)</span>
                      </label>
                      <div className="relative">
                        <input
                          type={showNewPwd ? 'text' : 'password'}
                          placeholder="Leave blank to keep"
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          className="w-full px-3.5 pr-9 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowNewPwd(!showNewPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        >
                          {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="block text-gray-600 mb-1 font-medium">Confirm new password</label>
                      <input
                        type={showNewPwd ? 'text' : 'password'}
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        disabled={!isPasswordChanged}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none disabled:opacity-50"
                      />
                    </div>
                  </div>

                  {isPasswordChanged && (
                    <p className="text-[10px] text-gray-500">
                      Must be 8+ characters with at least 1 uppercase letter, 1 number, and 1 special symbol.
                    </p>
                  )}

                  {/* Current Password Verification (Required when changing email or password) */}
                  {requiresCurrentPassword && (
                    <div className="p-3 bg-amber-50/80 border border-amber-200 rounded-xl space-y-1.5">
                      <label className="block text-amber-900 font-semibold text-[11px]">
                        Current password required to save email/password changes
                      </label>
                      <div className="relative">
                        <input
                          type={showCurrentPwd ? 'text' : 'password'}
                          required
                          placeholder="Enter your current password"
                          value={currentPassword}
                          onChange={(e) => setCurrentPassword(e.target.value)}
                          className="w-full px-3.5 pr-9 py-2 bg-white border border-amber-300 rounded-xl focus:border-gray-900 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-700"
                        >
                          {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Public Profile Visibility Controls */}
                <div className="pt-3 border-t border-gray-200 space-y-2.5">
                  <div>
                    <div className="flex items-center gap-1.5 text-gray-900 font-bold text-xs">
                      <Eye className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Public Profile Visibility</span>
                    </div>
                    <p className="text-[10px] text-gray-500 mt-0.5">
                      Name, @username, avatar, verification, ratings, and listed gear are always public. Choose which extra details others can see:
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { key: 'showEmail', label: 'Email' },
                      { key: 'showPhone', label: 'Phone' },
                      { key: 'showAddress', label: 'Location' },
                      { key: 'showAge', label: 'Age' },
                      { key: 'showGender', label: 'Gender' }
                    ].map(({ key, label }) => {
                      const enabled = Boolean(editPublicSettings[key]);
                      return (
                        <button
                          key={key}
                          type="button"
                          onClick={() =>
                            setEditPublicSettings((prev) => ({ ...prev, [key]: !prev[key] }))
                          }
                          className={`flex items-center justify-between px-3 py-2 rounded-xl border text-[11px] font-semibold transition-all ${
                            enabled
                              ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                              : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          <span>{label}</span>
                          <span
                            className={`w-4 h-4 rounded-full flex items-center justify-center ${
                              enabled ? 'bg-emerald-600 text-white' : 'bg-gray-200 text-transparent'
                            }`}
                          >
                            <Check className="w-2.5 h-2.5" />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={usernameStatus.state === 'taken' || usernameStatus.state === 'invalid' || usernameStatus.state === 'checking'}
                    className="w-full py-3.5 bg-gray-900 hover:bg-black disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-semibold rounded-xl shadow-md transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Save Profile Changes</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>

              </form>
            )}

          </div>
        </div>
      )}

      {/* ORDER DETAILS MODAL POPUP */}
      {selectedOrder && (() => {
        const currentUserId = String(user?._id || user?.id || '');
        const isOwnerView = String(selectedOrder.owner?._id || selectedOrder.owner || '') === currentUserId;
        const counterparty = isOwnerView ? selectedOrder.renter : selectedOrder.owner;
        const counterpartyLabel = isOwnerView ? 'Renter' : 'Equipment Owner';
        const orderShortId = String(selectedOrder._id || '').slice(-8).toUpperCase();

        return (
          <div
            onClick={() => setSelectedOrder(null)}
            className="fixed inset-0 z-[9999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl space-y-5 border border-gray-100 relative my-auto"
            >
              <button
                onClick={() => setSelectedOrder(null)}
                className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Header: Equipment Summary */}
              <div className="flex items-start gap-3.5 pr-8">
                <div className="w-16 h-16 rounded-2xl bg-gray-100 border border-gray-200 overflow-hidden shrink-0 flex items-center justify-center text-2xl">
                  {selectedOrder.equipment?.images?.[0] ? (
                    <img
                      src={selectedOrder.equipment.images[0]}
                      alt={selectedOrder.equipment.title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span>{selectedOrder.equipment?.icon || '📷'}</span>
                  )}
                </div>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full">
                      Order #{orderShortId || 'RENT'}
                    </span>
                    <span className="text-[10px] font-bold capitalize bg-emerald-100 text-emerald-800 px-2.5 py-0.5 rounded-full">
                      {(selectedOrder.status || 'Active').replace(/_/g, ' ')}
                    </span>
                  </div>
                  <h3 className="font-bold text-base text-gray-900 leading-snug">
                    {selectedOrder.equipment?.title || selectedOrder.title || 'Equipment Rental'}
                  </h3>
                  {selectedOrder.equipment?.location?.address && (
                    <p className="text-[11px] text-gray-500 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span className="truncate">{selectedOrder.equipment.location.address}</span>
                    </p>
                  )}
                </div>
              </div>

              {/* Owner / Counterparty Card (Clickable to Public Profile) */}
              {counterparty && (
                <Link
                  to={counterparty._id ? `/user/${counterparty._id}` : '#'}
                  onClick={() => setSelectedOrder(null)}
                  className="p-3.5 bg-gray-50 hover:bg-gray-100/80 border border-gray-200 rounded-2xl flex items-center justify-between gap-3 transition-colors group"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                      {counterparty.avatar ? (
                        <img src={counterparty.avatar} alt={getPersonName(counterparty)} className="w-full h-full object-cover" />
                      ) : (
                        <span>{counterparty.firstName?.[0] || 'U'}{counterparty.lastName?.[0] || ''}</span>
                      )}
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide block">
                        {counterpartyLabel}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-gray-900 group-hover:underline truncate">
                          {getPersonName(counterparty)}
                        </span>
                        {counterparty.username && (
                          <span className="text-[11px] font-semibold text-indigo-600">
                            @{counterparty.username}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                  {counterparty.isVerified ? (
                    <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0">
                      Verified ✓
                    </span>
                  ) : (
                    <span className="text-[10px] font-semibold text-gray-600 bg-gray-200/70 px-2.5 py-0.5 rounded-full shrink-0">
                      Unverified
                    </span>
                  )}
                </Link>
              )}

              {/* Rental Dates & Delivery Details */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3.5 bg-[#FAF9F6] border border-gray-200/80 rounded-2xl space-y-1">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Rental Period
                  </span>
                  <p className="font-bold text-gray-900">
                    {selectedOrder.startDate
                      ? `${new Date(selectedOrder.startDate).toLocaleDateString()} – ${new Date(selectedOrder.endDate).toLocaleDateString()}`
                      : 'Scheduled'}
                  </p>
                  <p className="text-[11px] text-gray-500">{selectedOrder.totalDays || 1} day(s) total</p>
                </div>

                <div className="p-3.5 bg-[#FAF9F6] border border-gray-200/80 rounded-2xl space-y-1">
                  <span className="text-[10px] text-gray-400 font-semibold uppercase flex items-center gap-1">
                    <Truck className="w-3 h-3" /> Fulfillment
                  </span>
                  <p className="font-bold text-gray-900 capitalize">
                    {selectedOrder.deliveryOption === 'delivery' ? 'Doorstep Delivery' : 'Self Pickup'}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Booked {selectedOrder.createdAt ? new Date(selectedOrder.createdAt).toLocaleDateString() : 'recently'}
                  </p>
                </div>
              </div>

              {selectedOrder.specialRequests && (
                <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl text-xs text-amber-900">
                  <span className="font-semibold">Note: </span>
                  {selectedOrder.specialRequests}
                </div>
              )}

              {/* Payment & Escrow Breakdown */}
              <div className="p-4 bg-gray-50 border border-gray-200 rounded-2xl space-y-2 text-xs">
                <div className="flex items-center justify-between pb-2 border-b border-gray-200">
                  <span className="font-bold text-gray-900 flex items-center gap-1.5">
                    <CreditCard className="w-3.5 h-3.5 text-indigo-600" /> Payment & Escrow Summary
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {selectedOrder.escrowReleased
                      ? 'Escrow Released ✓'
                      : selectedOrder.escrowHeld
                        ? 'Escrow Held 🔒'
                        : 'Pending Payment'}
                  </span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>
                    Rs {(selectedOrder.dailyRate || selectedOrder.equipment?.dailyRate || 0).toLocaleString()} × {selectedOrder.totalDays || 1} day(s)
                  </span>
                  <span className="font-medium text-gray-900">Rs {(selectedOrder.subtotal || 0).toLocaleString()}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>Service fee</span>
                  <span className="font-medium text-gray-900">Rs {(selectedOrder.serviceFee || 0).toLocaleString()}</span>
                </div>

                {(selectedOrder.deliveryFee || 0) > 0 && (
                  <div className="flex justify-between text-gray-600">
                    <span>Delivery fee</span>
                    <span className="font-medium text-gray-900">Rs {selectedOrder.deliveryFee.toLocaleString()}</span>
                  </div>
                )}

                <div className="flex justify-between font-bold text-sm text-gray-900 pt-2 border-t border-gray-200">
                  <span>Total Amount</span>
                  <span>Rs {(selectedOrder.totalAmount || 0).toLocaleString()}</span>
                </div>

                {selectedOrder.payment && (
                  <div className="pt-2 border-t border-gray-200/80 text-[11px] text-gray-500 flex flex-wrap items-center justify-between gap-2">
                    <span className="capitalize">Method: <strong className="text-gray-800">{selectedOrder.payment.paymentMethod}</strong></span>
                    <span className="font-mono text-[10px] text-gray-500">{selectedOrder.payment.transactionId}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                {selectedOrder.equipment?._id && (
                  <Link
                    to={`/equipment/${selectedOrder.equipment._id}`}
                    onClick={() => setSelectedOrder(null)}
                    className="flex-1 py-2.5 px-3.5 bg-gray-100 hover:bg-gray-200 text-gray-900 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Gear</span>
                  </Link>
                )}

                {counterparty?._id && (
                  <button
                    type="button"
                    onClick={() => {
                      const target = counterparty;
                      const eq = selectedOrder.equipment;
                      setSelectedOrder(null);
                      navigate('/messages', {
                        state: {
                          recipient: target,
                          equipment: eq ? { _id: eq._id, title: eq.title, dailyRate: eq.dailyRate, images: eq.images } : null
                        }
                      });
                    }}
                    className="flex-1 py-2.5 px-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Message {isOwnerView ? 'Renter' : 'Owner'}</span>
                  </button>
                )}

                {selectedOrder.status !== 'cancelled' && selectedOrder.equipment?._id && counterparty?._id && (
                  postedBookingIds.has(String(selectedOrder._id || '')) ? (
                    <div className="w-full py-2.5 px-3.5 bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Review Submitted ✓</span>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        const order = selectedOrder;
                        setSelectedOrder(null);
                        navigate('/rating', { state: { booking: order, equipment: order.equipment } });
                      }}
                      className="w-full py-2.5 px-3.5 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
                      <span>Rate & Review {isOwnerView ? 'Renter' : 'Owner'}</span>
                    </button>
                  )
                )}
              </div>

            </div>
          </div>
        );
      })()}

      {/* MY EQUIPMENT LISTING DETAILS & MANAGEMENT MODAL */}
      {selectedListing && (() => {
        const stats = getListingBookingStats(selectedListing._id);
        const images = Array.isArray(selectedListing.images) ? selectedListing.images : [];
        const hasActiveBookings = stats.activeCount > 0;

        return (
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto"
            onClick={closeListingModal}
          >
            <div
              className="bg-white rounded-3xl p-6 sm:p-7 max-w-lg w-full shadow-2xl border border-gray-100 relative my-8 space-y-5 max-h-[90vh] overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              {/* Close Button */}
              <button
                type="button"
                onClick={closeListingModal}
                aria-label="Close listing details"
                className="absolute top-5 right-5 p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Modal Header */}
              <div className="pr-8 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 px-2.5 py-0.5 rounded-full">
                    {selectedListing.category || 'Equipment'}
                  </span>
                  {selectedListing.isPaused ? (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-200">
                      Paused · Hidden from Marketplace
                    </span>
                  ) : (
                    <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                      Active Listing
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-lg text-gray-900 leading-snug">
                  {isEditingListing ? 'Edit Equipment Listing' : selectedListing.title}
                </h3>
                {!isEditingListing && selectedListing.createdAt && (
                  <p className="text-[11px] text-gray-400">
                    Listed on {new Date(selectedListing.createdAt).toLocaleDateString()} · ID #{String(selectedListing._id).slice(-6).toUpperCase()}
                  </p>
                )}
              </div>

              {/* Feedback / Error Banners */}
              {listingFeedback && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-medium flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{listingFeedback}</span>
                </div>
              )}

              {listingError && (
                <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{listingError}</span>
                </div>
              )}

              {isEditingListing ? (
                /* INLINE EDIT FORM */
                <form onSubmit={handleSaveListingEdit} className="space-y-4 text-xs">
                  <div>
                    <label className="block text-gray-600 font-medium mb-1">Equipment Title</label>
                    <input
                      type="text"
                      required
                      value={editListingForm.title}
                      onChange={(e) => setEditListingForm((prev) => ({ ...prev, title: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-gray-600 font-medium mb-1">Category</label>
                      <select
                        value={editListingForm.category}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, category: e.target.value }))}
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                      >
                        {LISTING_CATEGORIES.map((cat) => (
                          <option key={cat} value={cat}>{cat}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-gray-600 font-medium mb-1">Location</label>
                      <input
                        type="text"
                        required
                        value={editListingForm.location}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, location: e.target.value }))}
                        placeholder="e.g. Gulberg III, Lahore"
                        className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-gray-600 font-medium mb-1">Description</label>
                    <textarea
                      rows={3}
                      required
                      value={editListingForm.description}
                      onChange={(e) => setEditListingForm((prev) => ({ ...prev, description: e.target.value }))}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <label className="block text-gray-600 font-medium mb-1">Daily (Rs)</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={editListingForm.dailyRate}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, dailyRate: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 font-medium mb-1">Weekly (Rs)</label>
                      <input
                        type="number"
                        required
                        min="1"
                        value={editListingForm.weeklyRate}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, weeklyRate: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-semibold"
                      />
                    </div>
                    <div>
                      <label className="block text-gray-600 font-medium mb-1">Deposit (Rs)</label>
                      <input
                        type="number"
                        min="0"
                        value={editListingForm.securityDeposit}
                        onChange={(e) => setEditListingForm((prev) => ({ ...prev, securityDeposit: e.target.value }))}
                        className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-semibold"
                      />
                    </div>
                  </div>

                  <div className="flex gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setIsEditingListing(false);
                        setListingError('');
                      }}
                      disabled={listingActionLoading}
                      className="flex-1 py-2.5 px-4 bg-gray-100 hover:bg-gray-200 text-gray-800 font-semibold rounded-xl transition-colors"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={listingActionLoading}
                      className="flex-1 py-2.5 px-4 bg-gray-900 hover:bg-black text-white font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-60"
                    >
                      {listingActionLoading ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </form>
              ) : (
                /* VIEW MODE */
                <>
                  {/* Equipment Photo & Gallery */}
                  <div className="space-y-2.5">
                    <div className="h-48 bg-[#EFEFEF] rounded-2xl border border-gray-200 overflow-hidden flex items-center justify-center relative">
                      {images.length > 0 ? (
                        <img
                          src={images[listingActiveImageIdx] || images[0]}
                          alt={selectedListing.title}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="text-5xl">{selectedListing.icon || '📷'}</span>
                      )}
                      {images.length > 1 && (
                        <span className="absolute bottom-2.5 right-2.5 bg-black/70 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full">
                          {listingActiveImageIdx + 1} / {images.length}
                        </span>
                      )}
                    </div>

                    {images.length > 1 && (
                      <div className="flex gap-2 overflow-x-auto pb-1">
                        {images.map((imgUrl, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() => setListingActiveImageIdx(idx)}
                            className={`w-14 h-11 shrink-0 rounded-lg overflow-hidden border-2 transition-all ${
                              listingActiveImageIdx === idx
                                ? 'border-gray-900'
                                : 'border-gray-200 opacity-70 hover:opacity-100'
                            }`}
                          >
                            <img src={imgUrl} alt={`Thumbnail ${idx + 1}`} className="w-full h-full object-cover" />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Active Booking Protection Notice */}
                  {hasActiveBookings && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-[11px] text-amber-900 flex items-start gap-2">
                      <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                      <span>
                        <strong>{stats.activeCount} active rental{stats.activeCount > 1 ? 's' : ''} in progress.</strong>{' '}
                        You can edit or pause this listing anytime, while permanent deletion is locked until active rentals complete.
                      </span>
                    </div>
                  )}

                  {/* Pricing & Stats Grid */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                    <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl">
                      <span className="text-[10px] text-gray-500 block">Daily Rate</span>
                      <span className="font-bold text-gray-900">Rs {Number(selectedListing.dailyRate || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl">
                      <span className="text-[10px] text-gray-500 block">Weekly Rate</span>
                      <span className="font-bold text-gray-900">Rs {Number(selectedListing.weeklyRate || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl">
                      <span className="text-[10px] text-gray-500 block">Deposit</span>
                      <span className="font-bold text-gray-900">Rs {Number(selectedListing.securityDeposit || 0).toLocaleString()}</span>
                    </div>
                    <div className="p-3 bg-gray-50 border border-gray-200/80 rounded-xl">
                      <span className="text-[10px] text-gray-500 block">Bookings</span>
                      <span className="font-bold text-gray-900">{stats.totalBookings}</span>
                    </div>
                  </div>

                  {/* Details Summary */}
                  <div className="p-4 bg-gray-50/70 border border-gray-200/80 rounded-2xl space-y-2.5 text-xs">
                    <p className="text-gray-700 leading-relaxed">{selectedListing.description}</p>
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-gray-500 pt-1 border-t border-gray-200/70">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-gray-400" />
                        {selectedListing.location?.address || selectedListing.location?.city || 'Pakistan'}
                      </span>
                      <span className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        {selectedListing.rating || 4.9} ({selectedListing.totalReviews || 0} reviews)
                      </span>
                    </div>
                  </div>

                  {/* Permanent Delete Confirmation Box */}
                  {confirmDeleteListing && (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-2xl space-y-3 text-xs">
                      <div className="flex items-start gap-2 text-red-800">
                        <Trash2 className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                        <div>
                          <p className="font-bold">Delete this listing permanently?</p>
                          <p className="text-[11px] text-red-700 mt-0.5">
                            This will permanently remove <strong>{selectedListing.title}</strong> from RentEdge and cannot be undone.
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteListing(false)}
                          disabled={listingActionLoading}
                          className="flex-1 py-2 bg-white hover:bg-gray-50 text-gray-700 border border-gray-200 font-semibold rounded-xl transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleDeleteListing}
                          disabled={listingActionLoading}
                          className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white font-semibold rounded-xl shadow-sm transition-colors disabled:opacity-60"
                        >
                          {listingActionLoading ? 'Deleting...' : 'Yes, Delete Permanently'}
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1">
                    <Link
                      to={`/equipment/${selectedListing._id}`}
                      onClick={closeListingModal}
                      className="py-2.5 px-3.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>View Public Page</span>
                    </Link>

                    <button
                      type="button"
                      onClick={startEditListing}
                      disabled={listingActionLoading}
                      className="py-2.5 px-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 shadow-sm transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit Listing</span>
                    </button>

                    <button
                      type="button"
                      onClick={handleTogglePauseListing}
                      disabled={listingActionLoading}
                      className={`py-2.5 px-3.5 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 border transition-colors ${
                        selectedListing.isPaused
                          ? 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200'
                          : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200'
                      }`}
                    >
                      {selectedListing.isPaused ? (
                        <>
                          <PlayCircle className="w-3.5 h-3.5" />
                          <span>{listingActionLoading ? 'Updating...' : 'Resume Listing'}</span>
                        </>
                      ) : (
                        <>
                          <PauseCircle className="w-3.5 h-3.5" />
                          <span>{listingActionLoading ? 'Updating...' : 'Pause Listing'}</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setListingError('');
                        setListingFeedback('');
                        setConfirmDeleteListing(true);
                      }}
                      disabled={listingActionLoading || hasActiveBookings}
                      title={hasActiveBookings ? 'Cannot delete while an active rental is in progress' : 'Delete listing permanently'}
                      className="py-2.5 px-3.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 text-xs font-semibold rounded-xl flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Delete Permanently</span>
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        );
      })()}

    </div>
  );
};

export default Dashboard;
