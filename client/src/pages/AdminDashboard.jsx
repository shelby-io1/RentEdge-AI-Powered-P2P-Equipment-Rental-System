import React, { useState, useEffect, useContext, useCallback } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  Zap, ShieldCheck, Users, Package, AlertTriangle, CheckCircle, Lock, RefreshCw, Trash2, MapPin, X,
  BarChart3, ShoppingBag, Star, LogOut, Search, Download, Ban, Eye, EyeOff, Sparkles,
  ChevronLeft, ChevronRight, CreditCard, Menu, ExternalLink, TrendingUp, MessageSquare
} from 'lucide-react';
import axios from 'axios';
import AdminMessagesPanel from '../components/AdminMessagesPanel';

const getFullName = (u) =>
  [u?.firstName, u?.middleName, u?.lastName].filter(Boolean).join(' ') || 'User';

const getInitials = (u) =>
  `${u?.firstName?.[0] || 'U'}${u?.lastName?.[0] || ''}`.toUpperCase();

const escapeCsv = (val) => {
  const str = val === null || val === undefined ? '' : String(val);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
};

const downloadCsv = (filename, headers, rows) => {
  const lines = [
    headers.map(escapeCsv).join(','),
    ...rows.map((row) => row.map(escapeCsv).join(','))
  ];
  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

const STATUS_COLORS = {
  requested: 'bg-blue-50 text-blue-700 border-blue-200',
  approved: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  escrow_paid: 'bg-purple-50 text-purple-700 border-purple-200',
  active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending_return: 'bg-amber-50 text-amber-800 border-amber-200',
  completed: 'bg-gray-100 text-gray-800 border-gray-300',
  disputed: 'bg-red-50 text-red-700 border-red-200',
  cancelled: 'bg-gray-100 text-gray-500 border-gray-200'
};

const ALL_BOOKING_STATUSES = [
  'requested', 'approved', 'escrow_paid', 'active', 'pending_return', 'completed', 'disputed', 'cancelled'
];

const AdminDashboard = () => {
  const { adminUser, adminToken, adminLogout } = useContext(AuthContext);
  const navigate = useNavigate();

  const [activeSection, setActiveSection] = useState('overview'); // overview | users | equipment | orders | disputes | reviews | messages
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [confirmModal, setConfirmModal] = useState(null);
  const [inspectUser, setInspectUser] = useState(null);
  const [messageTargetUser, setMessageTargetUser] = useState(null);

  // Overview state
  const [overview, setOverview] = useState({
    kpis: {
      totalUsers: 0, verifiedUsers: 0, unverifiedUsers: 0, suspendedUsers: 0,
      activeListings: 0, featuredListings: 0, totalBookings: 0, activeBookings: 0,
      completedBookings: 0, openDisputes: 0, totalReviews: 0, hiddenReviews: 0,
      unreadMessages: 0, escrowInHold: 0, totalEscrowVolume: 0, platformServiceFeeRevenue: 0
    },
    categoryBreakdown: [],
    cityBreakdown: [],
    bookingStatusBreakdown: [],
    recentActivity: { users: [], equipment: [], bookings: [], reviews: [] }
  });
  const [overviewLoading, setOverviewLoading] = useState(true);

  // Users state
  const [usersData, setUsersData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [userSearch, setUserSearch] = useState('');
  const [userStatusFilter, setUserStatusFilter] = useState('all');
  const [usersPage, setUsersPage] = useState(1);
  const [usersLoading, setUsersLoading] = useState(false);

  // Equipment state
  const [equipData, setEquipData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [equipSearch, setEquipSearch] = useState('');
  const [equipCategory, setEquipCategory] = useState('All');
  const [equipCity, setEquipCity] = useState('All');
  const [equipFeaturedOnly, setEquipFeaturedOnly] = useState(false);
  const [equipPage, setEquipPage] = useState(1);
  const [equipLoading, setEquipLoading] = useState(false);

  // Orders & Payments state
  const [ordersSubTab, setOrdersSubTab] = useState('bookings'); // bookings | payments
  const [bookingsData, setBookingsData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [bookingStatusFilter, setBookingStatusFilter] = useState('all');
  const [bookingsPage, setBookingsPage] = useState(1);
  const [payments, setPayments] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(false);

  // Disputes state
  const [disputes, setDisputes] = useState([]);
  const [resolutionNotes, setResolutionNotes] = useState({});
  const [disputesLoading, setDisputesLoading] = useState(false);

  // Reviews state
  const [reviewsData, setReviewsData] = useState({ items: [], total: 0, page: 1, totalPages: 1 });
  const [reviewFilter, setReviewFilter] = useState('all');
  const [reviewsPage, setReviewsPage] = useState(1);
  const [reviewsLoading, setReviewsLoading] = useState(false);

  const getAuthConfig = useCallback(() => {
    const token = adminToken || localStorage.getItem('rentedge_admin_token');
    return token ? { headers: { Authorization: `Bearer ${token}` } } : {};
  }, [adminToken]);

  const showNotice = useCallback((msg) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(''), 3200);
  }, []);

  const fetchOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const res = await axios.get('/api/admin/overview', getAuthConfig());
      if (res.data) setOverview(res.data);
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to load admin overview.');
    } finally {
      setOverviewLoading(false);
    }
  }, [getAuthConfig, showNotice]);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await axios.get('/api/admin/users', {
        ...getAuthConfig(),
        params: { search: userSearch, status: userStatusFilter, page: usersPage, limit: 15 }
      });
      if (res.data && Array.isArray(res.data.items)) {
        setUsersData(res.data);
      }
    } catch (err) {
      showNotice('Failed to load users.');
    } finally {
      setUsersLoading(false);
    }
  }, [getAuthConfig, userSearch, userStatusFilter, usersPage, showNotice]);

  const fetchEquipment = useCallback(async () => {
    setEquipLoading(true);
    try {
      const res = await axios.get('/api/admin/equipment', {
        ...getAuthConfig(),
        params: {
          search: equipSearch,
          category: equipCategory,
          city: equipCity,
          featured: equipFeaturedOnly ? 'featured' : 'all',
          page: equipPage,
          limit: 20
        }
      });
      if (res.data && Array.isArray(res.data.items)) {
        setEquipData(res.data);
      }
    } catch (err) {
      showNotice('Failed to load equipment.');
    } finally {
      setEquipLoading(false);
    }
  }, [getAuthConfig, equipSearch, equipCategory, equipCity, equipFeaturedOnly, equipPage, showNotice]);

  const fetchOrdersAndPayments = useCallback(async () => {
    setOrdersLoading(true);
    try {
      const [bkRes, payRes] = await Promise.all([
        axios.get('/api/admin/bookings', {
          ...getAuthConfig(),
          params: { status: bookingStatusFilter, page: bookingsPage, limit: 15 }
        }),
        axios.get('/api/admin/payments', getAuthConfig())
      ]);
      if (bkRes.data && Array.isArray(bkRes.data.items)) {
        setBookingsData(bkRes.data);
      }
      if (Array.isArray(payRes.data)) {
        setPayments(payRes.data);
      }
    } catch (err) {
      showNotice('Failed to load bookings & payments.');
    } finally {
      setOrdersLoading(false);
    }
  }, [getAuthConfig, bookingStatusFilter, bookingsPage, showNotice]);

  const fetchDisputes = useCallback(async () => {
    setDisputesLoading(true);
    try {
      const res = await axios.get('/api/admin/disputes', getAuthConfig());
      setDisputes(Array.isArray(res.data) ? res.data : []);
    } catch (err) {
      showNotice('Failed to load disputes.');
    } finally {
      setDisputesLoading(false);
    }
  }, [getAuthConfig, showNotice]);

  const fetchReviews = useCallback(async () => {
    setReviewsLoading(true);
    try {
      const res = await axios.get('/api/admin/reviews', {
        ...getAuthConfig(),
        params: { filter: reviewFilter, page: reviewsPage, limit: 15 }
      });
      if (res.data && Array.isArray(res.data.items)) {
        setReviewsData(res.data);
      }
    } catch (err) {
      showNotice('Failed to load reviews.');
    } finally {
      setReviewsLoading(false);
    }
  }, [getAuthConfig, reviewFilter, reviewsPage, showNotice]);

  useEffect(() => {
    fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeSection === 'users') fetchUsers();
  }, [activeSection, fetchUsers]);

  useEffect(() => {
    if (activeSection === 'equipment') fetchEquipment();
  }, [activeSection, fetchEquipment]);

  useEffect(() => {
    if (activeSection === 'orders') fetchOrdersAndPayments();
  }, [activeSection, fetchOrdersAndPayments]);

  useEffect(() => {
    if (activeSection === 'disputes') fetchDisputes();
  }, [activeSection, fetchDisputes]);

  useEffect(() => {
    if (activeSection === 'reviews') fetchReviews();
  }, [activeSection, fetchReviews]);

  const handleRefreshActive = () => {
    fetchOverview();
    if (activeSection === 'users') fetchUsers();
    if (activeSection === 'equipment') fetchEquipment();
    if (activeSection === 'orders') fetchOrdersAndPayments();
    if (activeSection === 'disputes') fetchDisputes();
    if (activeSection === 'reviews') fetchReviews();
  };

  // Actions
  const handleToggleVerify = async (u) => {
    try {
      await axios.put(`/api/admin/users/${u._id}/verify`, {}, getAuthConfig());
      showNotice(`${getFullName(u)} is now ${u.isVerified ? 'Unverified' : 'Verified ✓'}.`);
      fetchUsers();
      fetchOverview();
      if (inspectUser?._id === u._id) {
        setInspectUser((prev) => (prev ? { ...prev, isVerified: !prev.isVerified } : null));
      }
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to update verification.');
    }
  };

  const handleToggleSuspend = async (u) => {
    try {
      const res = await axios.put(`/api/admin/users/${u._id}/suspend`, {}, getAuthConfig());
      showNotice(res.data?.message || 'Account suspension updated.');
      fetchUsers();
      fetchOverview();
      if (inspectUser?._id === u._id) {
        setInspectUser((prev) => (prev ? { ...prev, isSuspended: !prev.isSuspended } : null));
      }
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to update suspension.');
    }
  };

  const handleToggleFeature = async (item) => {
    try {
      const res = await axios.put(`/api/admin/equipment/${item._id}/feature`, {}, getAuthConfig());
      showNotice(res.data?.message || 'Featured status updated.');
      fetchEquipment();
      fetchOverview();
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to update featured status.');
    }
  };

  const handleUpdateBookingStatus = async (bookingId, status) => {
    try {
      await axios.put(`/api/admin/bookings/${bookingId}/status`, { status }, getAuthConfig());
      showNotice(`Order status updated to ${status.replace(/_/g, ' ')}.`);
      fetchOrdersAndPayments();
      fetchOverview();
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to update order status.');
    }
  };

  const handleResolveDispute = async (disputeId, action) => {
    try {
      const note = resolutionNotes[disputeId] || '';
      await axios.put(`/api/admin/disputes/${disputeId}/resolve`, { action, note }, getAuthConfig());
      showNotice(action === 'release_owner' ? 'Escrow released to owner.' : 'Renter refunded.');
      fetchDisputes();
      fetchOverview();
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to resolve dispute.');
    }
  };

  const handleToggleReviewVisibility = async (rev) => {
    try {
      const res = await axios.put(`/api/admin/reviews/${rev._id}/visibility`, {}, getAuthConfig());
      showNotice(res.data?.message || 'Review visibility updated.');
      fetchReviews();
      fetchOverview();
    } catch (err) {
      showNotice(err.response?.data?.message || 'Failed to update review.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmModal) return;
    const { type, id } = confirmModal;
    try {
      if (type === 'user') {
        await axios.delete(`/api/admin/users/${id}`, getAuthConfig());
        showNotice('User account and associated listings removed.');
        setInspectUser(null);
        fetchUsers();
      } else if (type === 'equipment') {
        await axios.delete(`/api/admin/equipment/${id}`, getAuthConfig());
        showNotice('Equipment listing removed.');
        fetchEquipment();
      }
      fetchOverview();
    } catch (err) {
      showNotice(err.response?.data?.message || 'Delete failed.');
    } finally {
      setConfirmModal(null);
    }
  };

  // CSV Exports (fetches complete filtered dataset)
  const exportUsersCsv = async () => {
    try {
      const res = await axios.get('/api/admin/users', {
        ...getAuthConfig(),
        params: { search: userSearch, status: userStatusFilter }
      });
      const rows = (Array.isArray(res.data) ? res.data : []).map((u) => [
        u._id,
        getFullName(u),
        u.username ? `@${u.username}` : '',
        u.email,
        u.phone || '',
        u.isVerified ? 'Verified' : 'Unverified',
        u.isSuspended ? 'Suspended' : 'Active',
        u.listingsCount || 0,
        u.bookingsCount || 0,
        u.escrowBalance || 0,
        u.createdAt ? new Date(u.createdAt).toISOString() : ''
      ]);
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadCsv(
        `rentedge-users-${dateStr}.csv`,
        ['ID', 'Full Name', 'Username', 'Email', 'Phone', 'Verification', 'Account Status', 'Listings', 'Bookings', 'Escrow Balance (PKR)', 'Joined At'],
        rows
      );
      showNotice(`Exported ${rows.length} user(s) to CSV.`);
    } catch (err) {
      showNotice('Failed to export users CSV.');
    }
  };

  const exportEquipmentCsv = async () => {
    try {
      const res = await axios.get('/api/admin/equipment', {
        ...getAuthConfig(),
        params: {
          search: equipSearch,
          category: equipCategory,
          city: equipCity,
          featured: equipFeaturedOnly ? 'featured' : 'all'
        }
      });
      const rows = (Array.isArray(res.data) ? res.data : []).map((item) => [
        item._id,
        item.title,
        item.category,
        getFullName(item.owner),
        item.owner?.email || '',
        item.location?.city || '',
        item.location?.address || '',
        item.dailyRate || 0,
        item.weeklyRate || 0,
        item.isFeaturedForYou ? 'Featured' : 'Standard',
        item.rating || 0,
        item.createdAt ? new Date(item.createdAt).toISOString() : ''
      ]);
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadCsv(
        `rentedge-equipment-${dateStr}.csv`,
        ['ID', 'Title', 'Category', 'Owner Name', 'Owner Email', 'City', 'Address', 'Daily Rate (PKR)', 'Weekly Rate (PKR)', 'Featured', 'Rating', 'Created At'],
        rows
      );
      showNotice(`Exported ${rows.length} equipment listing(s) to CSV.`);
    } catch (err) {
      showNotice('Failed to export equipment CSV.');
    }
  };

  const exportOrdersCsv = async () => {
    try {
      const res = await axios.get('/api/admin/bookings', {
        ...getAuthConfig(),
        params: { status: bookingStatusFilter }
      });
      const rows = (Array.isArray(res.data) ? res.data : []).map((b) => [
        b._id,
        b.equipment?.title || 'Deleted Gear',
        getFullName(b.renter),
        b.renter?.email || '',
        getFullName(b.owner),
        b.owner?.email || '',
        b.startDate ? new Date(b.startDate).toLocaleDateString() : '',
        b.endDate ? new Date(b.endDate).toLocaleDateString() : '',
        b.totalDays || 1,
        b.totalAmount || 0,
        b.serviceFee || 0,
        b.status,
        b.escrowReleased ? 'Released' : b.escrowHeld ? 'Held' : 'None',
        b.payment?.transactionId || '',
        b.createdAt ? new Date(b.createdAt).toISOString() : ''
      ]);
      const dateStr = new Date().toISOString().slice(0, 10);
      downloadCsv(
        `rentedge-orders-${dateStr}.csv`,
        ['Order ID', 'Equipment', 'Renter', 'Renter Email', 'Owner', 'Owner Email', 'Start Date', 'End Date', 'Days', 'Total Amount (PKR)', 'Service Fee (PKR)', 'Status', 'Escrow', 'Transaction ID', 'Booked At'],
        rows
      );
      showNotice(`Exported ${rows.length} order(s) to CSV.`);
    } catch (err) {
      showNotice('Failed to export orders CSV.');
    }
  };

  const handleAdminLogout = () => {
    navigate('/', { replace: true });
    adminLogout();
  };

  const handleUnreadMessagesChange = useCallback((count) => {
    setOverview((prev) => ({
      ...prev,
      kpis: { ...prev.kpis, unreadMessages: count }
    }));
  }, []);

  const navItems = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    {
      id: 'users',
      label: 'Users',
      icon: Users,
      badge: overview.kpis.unverifiedUsers > 0 ? overview.kpis.unverifiedUsers : null,
      badgeTone: 'amber',
      badgeTitle: 'Users pending verification'
    },
    { id: 'equipment', label: 'Equipment', icon: Package },
    { id: 'orders', label: 'Orders & Escrow', icon: ShoppingBag },
    {
      id: 'disputes',
      label: 'Disputes',
      icon: AlertTriangle,
      badge: overview.kpis.openDisputes > 0 ? overview.kpis.openDisputes : null,
      badgeTone: 'red',
      badgeTitle: 'Open disputes requiring review'
    },
    { id: 'reviews', label: 'Reviews', icon: Star },
    { id: 'messages', label: 'Announcements', icon: MessageSquare }
  ];

  const sectionMeta = {
    overview: { title: 'Platform Overview', subtitle: 'Live analytics, category distribution, and recent marketplace activity' },
    users: { title: 'User Management', subtitle: 'Verify badges, inspect accounts, suspend access, or export user reports' },
    equipment: { title: 'Equipment Moderation', subtitle: 'Search, filter, promote Featured listings, and moderate catalog gear' },
    orders: { title: 'Orders & Escrow Ledger', subtitle: 'Track all rental bookings, payment transactions, and service fee revenue' },
    disputes: { title: 'Dispute Resolution Center', subtitle: 'Review open escrow cases and issue renter refunds or owner payouts' },
    reviews: { title: 'Reviews Moderation', subtitle: 'Audit community ratings and hide abusive or spam reviews' },
    messages: { title: 'Admin Announcements', subtitle: 'View automated notices sent to users and send official one-way announcements (no-reply)' }
  };

  const maxCategoryCount = Math.max(1, ...overview.categoryBreakdown.map((c) => c.count));
  const maxCityCount = Math.max(1, ...overview.cityBreakdown.map((c) => c.count));

  const renderPagination = (page, totalPages, total, onChange) => {
    if (totalPages <= 1) return null;
    return (
      <div className="px-4 py-3 border-t border-gray-100 bg-gray-50/60 flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="text-gray-500">
          Page <strong className="text-gray-900">{page}</strong> of <strong className="text-gray-900">{totalPages}</strong> ({total.toLocaleString()} total)
        </span>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => onChange(Math.max(1, page - 1))}
            disabled={page <= 1}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-gray-200 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
          >
            <ChevronLeft className="w-3.5 h-3.5" /> Prev
          </button>
          <button
            onClick={() => onChange(Math.min(totalPages, page + 1))}
            disabled={page >= totalPages}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white border border-gray-200 font-semibold text-gray-700 hover:bg-gray-100 disabled:opacity-40"
          >
            Next <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  };

  const SidebarContent = (
    <div className="flex flex-col h-full w-full p-5 overflow-hidden">
      {/* Admin Profile Block (matching My Profile sidebar) */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
            {getInitials(adminUser)}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-gray-900 truncate">{getFullName(adminUser)}</p>
            <p className="text-[11px] text-gray-500 truncate">{adminUser?.email}</p>
            <span className="inline-block mt-0.5 text-[10px] text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full font-semibold">
              Administrator ✓
            </span>
          </div>
        </div>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-gray-400 hover:text-gray-900 rounded-full hover:bg-gray-100"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Nav Links (non-scrollable, matching My Profile sidebar pills) */}
      <nav className="mt-5 space-y-1 text-xs font-medium text-gray-600">
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeSection === item.id;
          return (
            <button
              key={item.id}
              onClick={() => {
                setActiveSection(item.id);
                setMobileMenuOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl transition-all ${
                isActive
                  ? 'bg-gray-900 text-white font-semibold shadow-sm'
                  : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <Icon className="w-4 h-4" />
                <span>{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span
                  title={item.badgeTitle}
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                    item.badgeTone === 'red'
                      ? 'bg-red-500 text-white'
                      : item.badgeTone === 'amber'
                        ? isActive
                          ? 'bg-amber-400 text-gray-900'
                          : 'bg-amber-100 text-amber-800 border border-amber-200'
                        : isActive
                          ? 'bg-white/20 text-white'
                          : 'bg-gray-200/80 text-gray-700'
                  }`}
                >
                  {item.badge > 99 ? '99+' : item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Admin Portal Status Card (anchored at bottom of sidebar) */}
      <div className="mt-auto pt-4 border-t border-gray-200">
        <div className="bg-[#F5F5F3] border border-gray-200/80 p-3.5 rounded-2xl text-xs space-y-1">
          <span className="text-[11px] font-semibold text-gray-900 flex items-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            Admin Control Center
          </span>
          <p className="text-[10px] text-gray-500 leading-relaxed">
            Changes sync live with RentEdge marketplace and user sessions.
          </p>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F5F5F3]">
      {/* Top Navbar (aligned with RentEdge Navbar.jsx & official Zap logo) */}
      <header className="sticky top-0 z-40 bg-white/90 backdrop-blur-md border-b border-gray-200 px-3 sm:px-4 lg:px-8 py-2.5 sm:py-3">
        <div className="w-full flex items-center justify-between gap-2 sm:gap-4">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="lg:hidden p-2 rounded-xl border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 shrink-0"
            >
              <Menu className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 font-bold text-lg sm:text-xl tracking-tight text-gray-900 shrink-0">
              <div className="w-8 h-8 rounded-lg bg-gray-900 text-white flex items-center justify-center">
                <Zap className="w-4 h-4 fill-white" />
              </div>
              <span>RentEdge</span>
              <span className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-700 border border-gray-200 px-2 py-0.5 rounded-full">
                Admin
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              onClick={handleRefreshActive}
              title="Refresh data"
              aria-label="Refresh data"
              className="inline-flex items-center gap-1.5 bg-white border border-gray-200 hover:border-gray-300 px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-gray-700 shadow-2xs shrink-0 transition-all"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${overviewLoading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            <button
              onClick={handleAdminLogout}
              title="Logout"
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-semibold text-red-500 hover:text-red-700 hover:bg-red-50 transition-all shrink-0"
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-black/50" onClick={() => setMobileMenuOpen(false)} />
          <div className="relative z-10 h-full w-72 bg-white border-r border-gray-200 shadow-2xl overflow-hidden">
            {SidebarContent}
          </div>
        </div>
      )}

      {/* Full-Width Floating Rounded-3xl Split Workspace (fixed sidebar, scrollable main panel) */}
      <div className="w-full px-2.5 sm:px-5 py-2.5 sm:py-4 flex-1">
        <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-sm flex flex-col lg:flex-row lg:h-[calc(100vh-88px)] min-h-[calc(100vh-84px)]">
          {/* Desktop Sidebar (fixed, non-scrollable) */}
          <aside className="hidden lg:flex w-[280px] xl:w-[300px] shrink-0 border-r border-gray-200 bg-gray-50/50 overflow-hidden">
            {SidebarContent}
          </aside>

          {/* Mobile & Tablet 1-Tap Horizontal Navigation Strip (< lg) */}
          <div className="lg:hidden border-b border-gray-200 bg-gray-50/70 px-3 sm:px-5 py-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 text-xs font-medium">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeSection === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveSection(item.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-2 rounded-xl whitespace-nowrap transition-all ${
                      isActive
                        ? 'bg-gray-900 text-white font-semibold shadow-sm'
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100 hover:text-gray-900'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    <span>{item.label}</span>
                    {typeof item.badge === 'number' && item.badge > 0 && (
                      <span
                        title={item.badgeTitle}
                        className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                          item.badgeTone === 'red'
                            ? 'bg-red-500 text-white'
                            : item.badgeTone === 'amber'
                              ? isActive
                                ? 'bg-amber-400 text-gray-900'
                                : 'bg-amber-100 text-amber-800'
                              : isActive
                                ? 'bg-white/20 text-white'
                                : 'bg-gray-100 text-gray-700'
                        }`}
                      >
                        {item.badge > 99 ? '99+' : item.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Main Content Panel (scrolls independently) */}
          <div className="flex-1 min-w-0 p-4 sm:p-6 lg:p-7 space-y-5 sm:space-y-6 lg:overflow-y-auto">
            {/* Section Title Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 sm:pb-4 border-b border-gray-100">
              <div className="min-w-0">
                <h1 className="text-base sm:text-xl font-bold text-gray-900 truncate">
                  {sectionMeta[activeSection].title}
                </h1>
                <p className="text-[11px] sm:text-xs text-gray-500 mt-0.5">
                  {sectionMeta[activeSection].subtitle}
                </p>
              </div>
            </div>

            {statusMsg && (
              <div className="px-4 py-2.5 bg-gray-900 text-white text-xs font-medium rounded-xl flex items-center justify-between shadow-sm">
                <span>{statusMsg}</span>
                <button onClick={() => setStatusMsg('')} className="text-gray-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

          {/* ===================== SECTION 1: OVERVIEW ===================== */}
          {activeSection === 'overview' && (
            <div className="space-y-6">
              {/* 6 KPI Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
                <div className="bg-white p-3.5 sm:p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-1.5 sm:space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-[11px] sm:text-xs font-semibold">Total Users</span>
                    <Users className="w-4 h-4 text-indigo-600 shrink-0" />
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-gray-900">{overview.kpis.totalUsers}</p>
                  <p className="text-[10px] sm:text-[11px] text-gray-500 leading-snug">
                    <span className="text-emerald-700 font-semibold">{overview.kpis.verifiedUsers} verified</span>
                    {' · '}
                    <span>{overview.kpis.unverifiedUsers} unverified</span>
                    {overview.kpis.suspendedUsers > 0 && (
                      <>
                        {' · '}
                        <span className="text-red-600 font-semibold">{overview.kpis.suspendedUsers} suspended</span>
                      </>
                    )}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-xs font-semibold">Active Listings</span>
                    <Package className="w-4 h-4 text-emerald-600" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">{overview.kpis.activeListings}</p>
                  <p className="text-[11px] text-gray-500">
                    <span className="text-amber-600 font-semibold">{overview.kpis.featuredListings} featured</span> in &ldquo;For You&rdquo;
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-xs font-semibold">Total Bookings</span>
                    <ShoppingBag className="w-4 h-4 text-blue-600" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">{overview.kpis.totalBookings}</p>
                  <p className="text-[11px] text-gray-500">
                    <span className="text-emerald-700 font-semibold">{overview.kpis.activeBookings} active</span>
                    {' · '}
                    <span>{overview.kpis.completedBookings} completed</span>
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-xs font-semibold">Escrow in Hold</span>
                    <Lock className="w-4 h-4 text-amber-500" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">
                    Rs {(overview.kpis.escrowInHold || 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Total volume: Rs {(overview.kpis.totalEscrowVolume || 0).toLocaleString()}
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-xs font-semibold">Platform Fee Revenue</span>
                    <TrendingUp className="w-4 h-4 text-purple-600" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">
                    Rs {(overview.kpis.platformServiceFeeRevenue || 0).toLocaleString()}
                  </p>
                  <p className="text-[11px] text-gray-500">
                    Earned from non-cancelled bookings
                  </p>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-gray-200 shadow-2xs space-y-2">
                  <div className="flex items-center justify-between text-gray-500">
                    <span className="text-xs font-semibold">Open Disputes & Reviews</span>
                    <AlertTriangle className="w-4 h-4 text-red-500" />
                  </div>
                  <p className="text-2xl font-extrabold text-gray-900">{overview.kpis.openDisputes}</p>
                  <p className="text-[11px] text-gray-500">
                    {overview.kpis.totalReviews} reviews ({overview.kpis.hiddenReviews} hidden)
                  </p>
                </div>
              </div>

              {/* Analytics Bar Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-gray-900">Listings by Category</h3>
                    <span className="text-[11px] text-gray-400">{overview.kpis.activeListings} total</span>
                  </div>
                  <div className="space-y-3">
                    {overview.categoryBreakdown.map((cat) => (
                      <div key={cat.name} className="space-y-1 text-xs">
                        <div className="flex justify-between font-medium">
                          <span className="text-gray-700">{cat.name}</span>
                          <span className="font-bold text-gray-900">{cat.count}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gray-900 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(4, (cat.count / maxCategoryCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 p-6 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-sm text-gray-900">Listings by City</h3>
                    <span className="text-[11px] text-gray-400">Top cities</span>
                  </div>
                  <div className="space-y-3">
                    {overview.cityBreakdown.map((c) => (
                      <div key={c.name} className="space-y-1 text-xs">
                        <div className="flex justify-between font-medium">
                          <span className="text-gray-700 flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-gray-400" /> {c.name}
                          </span>
                          <span className="font-bold text-gray-900">{c.count}</span>
                        </div>
                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-indigo-600 rounded-full transition-all duration-500"
                            style={{ width: `${Math.max(4, (c.count / maxCityCount) * 100)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Recent Platform Activity */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-gray-900 uppercase tracking-wide">Newest Users</h3>
                    <button onClick={() => setActiveSection('users')} className="text-[11px] font-semibold text-indigo-600 hover:underline">
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {overview.recentActivity.users.map((u) => (
                      <div key={u._id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{getFullName(u)}</p>
                          <p className="text-[10px] text-gray-400 truncate">{u.email}</p>
                        </div>
                        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0 ${
                          u.isSuspended ? 'bg-red-50 text-red-600' : u.isVerified ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                        }`}>
                          {u.isSuspended ? 'Suspended' : u.isVerified ? 'Verified' : 'Unverified'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-gray-900 uppercase tracking-wide">Newest Gear</h3>
                    <button onClick={() => setActiveSection('equipment')} className="text-[11px] font-semibold text-indigo-600 hover:underline">
                      View all
                    </button>
                  </div>
                  <div className="divide-y divide-gray-100">
                    {overview.recentActivity.equipment.map((eq) => (
                      <div key={eq._id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                        <div className="min-w-0">
                          <p className="font-semibold text-gray-900 truncate">{eq.title}</p>
                          <p className="text-[10px] text-gray-400 truncate">
                            {eq.category} · {eq.location?.city || 'Pakistan'}
                          </p>
                        </div>
                        <span className="text-[11px] font-bold text-gray-900 shrink-0">
                          Rs {(eq.dailyRate || 0).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-2xs space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-bold text-xs text-gray-900 uppercase tracking-wide">Latest Bookings</h3>
                    <button onClick={() => setActiveSection('orders')} className="text-[11px] font-semibold text-indigo-600 hover:underline">
                      View all
                    </button>
                  </div>
                  {overview.recentActivity.bookings.length === 0 ? (
                    <p className="text-xs text-gray-400 py-4 text-center">No bookings placed yet.</p>
                  ) : (
                    <div className="divide-y divide-gray-100">
                      {overview.recentActivity.bookings.map((b) => (
                        <div key={b._id} className="py-2.5 flex items-center justify-between gap-2 text-xs">
                          <div className="min-w-0">
                            <p className="font-semibold text-gray-900 truncate">{b.equipment?.title || 'Equipment'}</p>
                            <p className="text-[10px] text-gray-400 truncate">
                              {getFullName(b.renter)} → {getFullName(b.owner)}
                            </p>
                          </div>
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border capitalize shrink-0 ${STATUS_COLORS[b.status] || 'bg-gray-100 text-gray-700'}`}>
                            {(b.status || '').replace(/_/g, ' ')}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ===================== SECTION 2: USERS ===================== */}
          {activeSection === 'users' && (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 flex-1 min-w-0">
                  <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-sm">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={userSearch}
                      onChange={(e) => {
                        setUserSearch(e.target.value);
                        setUsersPage(1);
                      }}
                      placeholder="Search name, @username, email..."
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {['all', 'verified', 'unverified', 'suspended'].map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          setUserStatusFilter(st);
                          setUsersPage(1);
                        }}
                        className={`px-3 py-1.5 rounded-xl font-semibold capitalize transition-all ${
                          userStatusFilter === st
                            ? 'bg-gray-900 text-white'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {st}
                      </button>
                    ))}
                  </div>
                </div>

                <button
                  onClick={exportUsersCsv}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Users List (Mobile Cards + Desktop Table) */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs">
                {usersLoading ? (
                  <div className="p-10 text-center text-xs text-gray-400">Loading users...</div>
                ) : usersData.items.length === 0 ? (
                  <div className="p-10 text-center text-xs text-gray-500">No users matched your filter.</div>
                ) : (
                  <>
                    {/* Mobile User Cards (< md) */}
                    <div className="md:hidden divide-y divide-gray-100">
                      {usersData.items.map((u) => (
                        <div key={u._id} className={`p-4 space-y-3 ${u.isSuspended ? 'bg-red-50/40' : ''}`}>
                          <div className="flex items-start justify-between gap-2.5">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-[11px] overflow-hidden shrink-0">
                                {u.avatar ? (
                                  <img src={u.avatar} alt={getFullName(u)} className="w-full h-full object-cover" />
                                ) : (
                                  <span>{getInitials(u)}</span>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-gray-900 truncate">{getFullName(u)}</p>
                                {u.username && (
                                  <p className="text-[11px] text-indigo-600 font-semibold truncate">@{u.username}</p>
                                )}
                                <p className="text-[11px] text-gray-500 truncate">{u.email}</p>
                              </div>
                            </div>
                            <div className="flex flex-col items-end gap-1 shrink-0">
                              {u.isVerified ? (
                                <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold text-[10px] border border-emerald-200">
                                  <CheckCircle className="w-3 h-3" /> Verified
                                </span>
                              ) : (
                                <span className="inline-flex items-center bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium text-[10px]">
                                  Unverified
                                </span>
                              )}
                              {u.isSuspended && (
                                <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                  <Ban className="w-3 h-3" /> Suspended
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-gray-500 bg-gray-50 px-3 py-2 rounded-xl">
                            <span><strong className="text-gray-900">{u.listingsCount || 0}</strong> gear</span>
                            <span>·</span>
                            <span><strong className="text-gray-900">{u.bookingsCount || 0}</strong> orders</span>
                            <span>·</span>
                            <span>Wallet: <strong className="text-gray-900">Rs {(u.escrowBalance || 0).toLocaleString()}</strong></span>
                          </div>

                          <div className="grid grid-cols-4 gap-1.5">
                            <button
                              onClick={() => setInspectUser(u)}
                              className="py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-[11px]"
                            >
                              Inspect
                            </button>
                            <button
                              onClick={() => handleToggleVerify(u)}
                              className={`py-2 rounded-xl font-semibold text-[11px] ${
                                u.isVerified
                                  ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                  : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              }`}
                            >
                              {u.isVerified ? 'Revoke' : 'Verify'}
                            </button>
                            <button
                              onClick={() => handleToggleSuspend(u)}
                              className={`py-2 rounded-xl font-semibold text-[11px] ${
                                u.isSuspended
                                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                  : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                              }`}
                            >
                              {u.isSuspended ? 'Reinstate' : 'Suspend'}
                            </button>
                            <button
                              onClick={() =>
                                setConfirmModal({
                                  type: 'user',
                                  id: u._id,
                                  title: `Delete ${getFullName(u)}?`,
                                  subtitle: `This permanently deletes ${u.email} and all their equipment listings.`
                                })
                              }
                              className="py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold text-[11px] flex items-center justify-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Users Table (md+) */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="p-4">User</th>
                            <th className="p-4">Contact</th>
                            <th className="p-4">Activity</th>
                            <th className="p-4">Status</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {usersData.items.map((u) => (
                            <tr key={u._id} className={`hover:bg-gray-50/70 ${u.isSuspended ? 'bg-red-50/30' : ''}`}>
                              <td className="p-4">
                                <div className="flex items-center gap-2.5">
                                  <div className="w-8 h-8 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-[10px] overflow-hidden shrink-0">
                                    {u.avatar ? (
                                      <img src={u.avatar} alt={getFullName(u)} className="w-full h-full object-cover" />
                                    ) : (
                                      <span>{getInitials(u)}</span>
                                    )}
                                  </div>
                                  <div>
                                    <p className="font-semibold text-gray-900">{getFullName(u)}</p>
                                    {u.username && (
                                      <p className="text-[11px] text-indigo-600 font-medium">@{u.username}</p>
                                    )}
                                  </div>
                                </div>
                              </td>
                              <td className="p-4 text-gray-500">
                                <p>{u.email}</p>
                                <p className="text-[11px] text-gray-400">{u.phone}</p>
                              </td>
                              <td className="p-4 text-gray-600">
                                <p><strong className="text-gray-900">{u.listingsCount || 0}</strong> gear · <strong className="text-gray-900">{u.bookingsCount || 0}</strong> orders</p>
                                <p className="text-[11px] text-gray-400">Wallet: Rs {(u.escrowBalance || 0).toLocaleString()}</p>
                              </td>
                              <td className="p-4">
                                <div className="flex flex-wrap items-center gap-1">
                                  {u.isVerified ? (
                                    <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full font-semibold text-[10px] border border-emerald-200">
                                      <CheckCircle className="w-3 h-3" /> Verified
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full font-medium text-[10px]">
                                      Unverified
                                    </span>
                                  )}
                                  {u.isSuspended && (
                                    <span className="inline-flex items-center gap-1 bg-red-100 text-red-700 px-2 py-0.5 rounded-full font-bold text-[10px]">
                                      <Ban className="w-3 h-3" /> Suspended
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => setInspectUser(u)}
                                    className="px-2.5 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 font-semibold text-[11px]"
                                    title="Inspect user"
                                  >
                                    Inspect
                                  </button>
                                  <button
                                    onClick={() => handleToggleVerify(u)}
                                    className={`px-2.5 py-1.5 rounded-lg font-semibold text-[11px] ${
                                      u.isVerified
                                        ? 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                        : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                    }`}
                                  >
                                    {u.isVerified ? 'Revoke' : 'Verify'}
                                  </button>
                                  <button
                                    onClick={() => handleToggleSuspend(u)}
                                    className={`px-2.5 py-1.5 rounded-lg font-semibold text-[11px] ${
                                      u.isSuspended
                                        ? 'bg-amber-600 hover:bg-amber-700 text-white'
                                        : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                                    }`}
                                  >
                                    {u.isSuspended ? 'Reinstate' : 'Suspend'}
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirmModal({
                                        type: 'user',
                                        id: u._id,
                                        title: `Delete ${getFullName(u)}?`,
                                        subtitle: `This permanently deletes ${u.email} and all their equipment listings.`
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                                    title="Delete user"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {renderPagination(usersData.page, usersData.totalPages, usersData.total, setUsersPage)}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ===================== SECTION 3: EQUIPMENT ===================== */}
          {activeSection === 'equipment' && (
            <div className="space-y-4">
              {/* Toolbar */}
              <div className="bg-white p-3.5 sm:p-4 rounded-2xl border border-gray-200 flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-2 flex-1 min-w-0">
                  <div className="relative w-full sm:flex-1 sm:min-w-[200px] sm:max-w-xs">
                    <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={equipSearch}
                      onChange={(e) => {
                        setEquipSearch(e.target.value);
                        setEquipPage(1);
                      }}
                      placeholder="Search title, city, address..."
                      className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div className="grid grid-cols-2 sm:flex sm:items-center gap-2">
                    <select
                      value={equipCategory}
                      onChange={(e) => {
                        setEquipCategory(e.target.value);
                        setEquipPage(1);
                      }}
                      className="w-full sm:w-auto px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-gray-900 focus:outline-none"
                    >
                      {['All', 'Photography', 'Construction', 'Power tools', 'Generators', 'Audio / AV', 'Tech'].map((c) => (
                        <option key={c} value={c}>{c === 'All' ? 'All Categories' : c}</option>
                      ))}
                    </select>
                    <select
                      value={equipCity}
                      onChange={(e) => {
                        setEquipCity(e.target.value);
                        setEquipPage(1);
                      }}
                      className="w-full sm:w-auto px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium focus:bg-white focus:border-gray-900 focus:outline-none"
                    >
                      {['All', 'Attock', 'Islamabad', 'Rawalpindi', 'Lahore'].map((c) => (
                        <option key={c} value={c}>{c === 'All' ? 'All Cities' : c}</option>
                      ))}
                    </select>
                  </div>
                  <button
                    onClick={() => {
                      setEquipFeaturedOnly(!equipFeaturedOnly);
                      setEquipPage(1);
                    }}
                    className={`w-full sm:w-auto inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                      equipFeaturedOnly
                        ? 'bg-amber-500 text-white border-amber-500'
                        : 'bg-gray-50 text-gray-700 border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Featured Only</span>
                  </button>
                </div>

                <button
                  onClick={exportEquipmentCsv}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors shrink-0"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Export CSV</span>
                </button>
              </div>

              {/* Equipment List (Mobile Cards + Desktop Table) */}
              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs">
                {equipLoading ? (
                  <div className="p-10 text-center text-xs text-gray-400">Loading equipment...</div>
                ) : equipData.items.length === 0 ? (
                  <div className="p-10 text-center text-xs text-gray-500">No equipment listings matched your filter.</div>
                ) : (
                  <>
                    {/* Mobile Equipment Cards (< md) */}
                    <div className="md:hidden divide-y divide-gray-100">
                      {equipData.items.map((item) => (
                        <div key={item._id} className="p-4 space-y-3">
                          <div className="flex items-start gap-3">
                            {item.images?.[0] ? (
                              <img
                                src={item.images[0]}
                                alt={item.title}
                                loading="lazy"
                                className="w-12 h-12 rounded-xl object-cover border border-gray-200 shrink-0"
                              />
                            ) : (
                              <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-lg shrink-0">
                                {item.icon || '📦'}
                              </div>
                            )}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-bold text-xs text-gray-900 line-clamp-1">{item.title}</p>
                                <span className="font-bold text-xs text-gray-900 shrink-0">
                                  Rs {(item.dailyRate || 0).toLocaleString()}
                                  <span className="font-normal text-[10px] text-gray-400">/d</span>
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 mt-1">
                                <span className="bg-gray-100 text-gray-700 px-2 py-0.5 rounded-full font-semibold text-[10px]">
                                  {item.category}
                                </span>
                                <span className="text-[11px] text-gray-500">{item.location?.city || 'Pakistan'}</span>
                                {item.isFeaturedForYou && (
                                  <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold">
                                    ★ Featured
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] text-gray-500 truncate mt-1">
                                Owner: <strong className="text-gray-800">{item.owner ? getFullName(item.owner) : 'Unknown'}</strong>
                                {item.owner?.email ? ` · ${item.owner.email}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => handleToggleFeature(item)}
                              className={`inline-flex items-center justify-center gap-1.5 py-2 rounded-xl font-semibold text-[11px] transition-colors ${
                                item.isFeaturedForYou
                                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                  : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                              }`}
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>{item.isFeaturedForYou ? 'Unfeature' : 'Feature'}</span>
                            </button>
                            <button
                              onClick={() =>
                                setConfirmModal({
                                  type: 'equipment',
                                  id: item._id,
                                  title: `Remove "${item.title}"?`,
                                  subtitle: 'This equipment listing will be permanently removed from the platform.'
                                })
                              }
                              className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 border border-red-200 font-semibold text-[11px]"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Remove</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Desktop Equipment Table (>= md) */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                          <tr>
                            <th className="p-4">Equipment</th>
                            <th className="p-4">Category</th>
                            <th className="p-4">Owner</th>
                            <th className="p-4">City</th>
                            <th className="p-4">Daily Rate</th>
                            <th className="p-4 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {equipData.items.map((item) => (
                            <tr key={item._id} className="hover:bg-gray-50/70">
                              <td className="p-4">
                                <div className="flex items-center gap-3">
                                  {item.images?.[0] ? (
                                    <img
                                      src={item.images[0]}
                                      alt={item.title}
                                      loading="lazy"
                                      className="w-11 h-11 rounded-xl object-cover border border-gray-200 shrink-0"
                                    />
                                  ) : (
                                    <div className="w-11 h-11 rounded-xl bg-gray-100 flex items-center justify-center text-lg shrink-0">
                                      {item.icon || '📦'}
                                    </div>
                                  )}
                                  <div className="min-w-0">
                                    <div className="flex items-center gap-1.5">
                                      <p className="font-semibold text-gray-900 truncate max-w-[220px]">{item.title}</p>
                                      {item.isFeaturedForYou && (
                                        <span className="text-[10px] bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded font-bold shrink-0">
                                          ★ Featured
                                        </span>
                                      )}
                                    </div>
                                    <p className="text-[11px] text-gray-400 line-clamp-1 max-w-xs">{item.description}</p>
                                  </div>
                                </div>
                              </td>
                              <td className="p-4">
                                <span className="bg-gray-100 text-gray-700 px-2.5 py-1 rounded-full font-semibold text-[11px]">
                                  {item.category}
                                </span>
                              </td>
                              <td className="p-4 text-gray-600">
                                {item.owner ? (
                                  <>
                                    <p className="font-medium text-gray-900">{getFullName(item.owner)}</p>
                                    <p className="text-[11px] text-gray-400">{item.owner.email}</p>
                                  </>
                                ) : (
                                  <span className="text-gray-400">Unknown</span>
                                )}
                              </td>
                              <td className="p-4 text-gray-600">{item.location?.city || 'Pakistan'}</td>
                              <td className="p-4 font-bold text-gray-900">
                                Rs {(item.dailyRate || 0).toLocaleString()}
                              </td>
                              <td className="p-4 text-right">
                                <div className="inline-flex items-center gap-1.5">
                                  <button
                                    onClick={() => handleToggleFeature(item)}
                                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-semibold text-[11px] transition-colors ${
                                      item.isFeaturedForYou
                                        ? 'bg-amber-500 hover:bg-amber-600 text-white'
                                        : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                                    }`}
                                  >
                                    <Sparkles className="w-3 h-3" />
                                    <span>{item.isFeaturedForYou ? 'Unfeature' : 'Feature'}</span>
                                  </button>
                                  <button
                                    onClick={() =>
                                      setConfirmModal({
                                        type: 'equipment',
                                        id: item._id,
                                        title: `Remove "${item.title}"?`,
                                        subtitle: 'This equipment listing will be permanently removed from the platform.'
                                      })
                                    }
                                    className="p-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 border border-red-200"
                                    title="Remove listing"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {renderPagination(equipData.page, equipData.totalPages, equipData.total, setEquipPage)}
                  </>
                )}
              </div>
            </div>
          )}

          {/* ===================== SECTION 4: ORDERS & ESCROW ===================== */}
          {activeSection === 'orders' && (
            <div className="space-y-4">
              {/* Sub-tabs + Export */}
              <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center justify-between gap-2.5 sm:gap-3">
                <div className="grid grid-cols-2 sm:flex sm:items-center gap-2 text-xs font-semibold">
                  <button
                    onClick={() => setOrdersSubTab('bookings')}
                    className={`px-3 sm:px-4 py-2 rounded-xl border transition-all text-center truncate ${
                      ordersSubTab === 'bookings'
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    Bookings ({bookingsData.total})
                  </button>
                  <button
                    onClick={() => setOrdersSubTab('payments')}
                    className={`px-3 sm:px-4 py-2 rounded-xl border transition-all inline-flex items-center justify-center gap-1.5 truncate ${
                      ordersSubTab === 'payments'
                        ? 'bg-gray-900 text-white border-gray-900'
                        : 'bg-white text-gray-700 border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    <CreditCard className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Escrow ({payments.length})</span>
                  </button>
                </div>

                {ordersSubTab === 'bookings' && (
                  <button
                    onClick={exportOrdersCsv}
                    className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-2xs transition-colors shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Orders CSV</span>
                  </button>
                )}
              </div>

              {ordersSubTab === 'bookings' ? (
                <>
                  {/* Status Filter Pills */}
                  <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 text-xs">
                    {['all', ...ALL_BOOKING_STATUSES].map((st) => (
                      <button
                        key={st}
                        onClick={() => {
                          setBookingStatusFilter(st);
                          setBookingsPage(1);
                        }}
                        className={`shrink-0 px-3 py-1.5 rounded-full font-semibold capitalize transition-all ${
                          bookingStatusFilter === st
                            ? 'bg-gray-900 text-white'
                            : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {st.replace(/_/g, ' ')}
                      </button>
                    ))}
                  </div>

                  <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs">
                    {ordersLoading ? (
                      <div className="p-10 text-center text-xs text-gray-400">Loading bookings...</div>
                    ) : bookingsData.items.length === 0 ? (
                      <div className="p-10 text-center text-xs text-gray-500">No bookings found for this status.</div>
                    ) : (
                      <>
                        {/* Mobile Booking Cards (< md) */}
                        <div className="md:hidden divide-y divide-gray-100">
                          {bookingsData.items.map((b) => (
                            <div key={b._id} className="p-4 space-y-3">
                              <div className="flex items-start justify-between gap-2.5">
                                <div className="min-w-0">
                                  <p className="font-bold text-xs text-gray-900 truncate">
                                    {b.equipment?.title || 'Deleted Gear'}
                                  </p>
                                  <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                                    #{String(b._id).slice(-8).toUpperCase()}
                                  </p>
                                </div>
                                <div className="text-right shrink-0">
                                  <p className="font-bold text-xs text-gray-900">
                                    Rs {(b.totalAmount || 0).toLocaleString()}
                                  </p>
                                  <p className="text-[10px] text-gray-500">
                                    {b.escrowReleased ? 'Released ✓' : b.escrowHeld ? 'Held 🔒' : 'Unpaid'}
                                  </p>
                                </div>
                              </div>

                              <div className="bg-gray-50 px-3 py-2 rounded-xl text-[11px] text-gray-600 space-y-1">
                                <p className="truncate">
                                  <strong className="text-gray-900">{getFullName(b.renter)}</strong>
                                  <span className="text-gray-400"> → </span>
                                  <strong className="text-gray-800">{getFullName(b.owner)}</strong>
                                </p>
                                <div className="flex flex-wrap items-center justify-between gap-1 text-[10px] text-gray-500">
                                  <span>
                                    {b.startDate ? new Date(b.startDate).toLocaleDateString() : '—'} –{' '}
                                    {b.endDate ? new Date(b.endDate).toLocaleDateString() : '—'} ({b.totalDays || 1}d)
                                  </span>
                                  <span>Fee: Rs {(b.serviceFee || 0).toLocaleString()}</span>
                                </div>
                              </div>

                              <div className="flex items-center justify-between gap-2">
                                <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">
                                  Status
                                </span>
                                <select
                                  value={b.status}
                                  onChange={(e) => handleUpdateBookingStatus(b._id, e.target.value)}
                                  className={`flex-1 max-w-[200px] px-2.5 py-2 rounded-xl border text-[11px] font-semibold capitalize focus:outline-none ${STATUS_COLORS[b.status] || 'bg-gray-100 text-gray-700'}`}
                                >
                                  {ALL_BOOKING_STATUSES.map((st) => (
                                    <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Desktop Booking Table (>= md) */}
                        <div className="hidden md:block overflow-x-auto">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                              <tr>
                                <th className="p-4">Order & Gear</th>
                                <th className="p-4">Renter → Owner</th>
                                <th className="p-4">Dates</th>
                                <th className="p-4">Amount & Escrow</th>
                                <th className="p-4 text-right">Status Override</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {bookingsData.items.map((b) => (
                                <tr key={b._id} className="hover:bg-gray-50/70">
                                  <td className="p-4">
                                    <p className="font-bold text-gray-900">{b.equipment?.title || 'Deleted Gear'}</p>
                                    <p className="text-[10px] font-mono text-gray-400">#{String(b._id).slice(-8).toUpperCase()}</p>
                                  </td>
                                  <td className="p-4 text-gray-600">
                                    <p><strong className="text-gray-900">{getFullName(b.renter)}</strong> (Renter)</p>
                                    <p className="text-[11px] text-gray-400">→ {getFullName(b.owner)} (Owner)</p>
                                  </td>
                                  <td className="p-4 text-gray-600">
                                    <p>
                                      {b.startDate ? new Date(b.startDate).toLocaleDateString() : '—'} –{' '}
                                      {b.endDate ? new Date(b.endDate).toLocaleDateString() : '—'}
                                    </p>
                                    <p className="text-[11px] text-gray-400">{b.totalDays || 1} day(s)</p>
                                  </td>
                                  <td className="p-4">
                                    <p className="font-bold text-gray-900">Rs {(b.totalAmount || 0).toLocaleString()}</p>
                                    <p className="text-[10px] text-gray-500">
                                      Fee: Rs {(b.serviceFee || 0).toLocaleString()} ·{' '}
                                      {b.escrowReleased ? 'Released ✓' : b.escrowHeld ? 'Held 🔒' : 'Unpaid'}
                                    </p>
                                  </td>
                                  <td className="p-4 text-right">
                                    <select
                                      value={b.status}
                                      onChange={(e) => handleUpdateBookingStatus(b._id, e.target.value)}
                                      className={`px-2.5 py-1.5 rounded-xl border text-[11px] font-semibold capitalize focus:outline-none ${STATUS_COLORS[b.status] || 'bg-gray-100 text-gray-700'}`}
                                    >
                                      {ALL_BOOKING_STATUSES.map((st) => (
                                        <option key={st} value={st}>{st.replace(/_/g, ' ')}</option>
                                      ))}
                                    </select>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                        {renderPagination(bookingsData.page, bookingsData.totalPages, bookingsData.total, setBookingsPage)}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs">
                  {payments.length === 0 ? (
                    <div className="p-10 text-center text-xs text-gray-500">No escrow payment transactions recorded yet.</div>
                  ) : (
                    <>
                      {/* Mobile Escrow Cards (< md) */}
                      <div className="md:hidden divide-y divide-gray-100">
                        {payments.map((p) => (
                          <div key={p._id} className="p-4 space-y-2.5">
                            <div className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-gray-900 truncate">
                                  {p.booking?.equipment?.title || 'Rental Booking'}
                                </p>
                                <p className="font-mono text-[10px] text-gray-500 truncate mt-0.5">{p.transactionId}</p>
                              </div>
                              <span className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-semibold capitalize ${
                                p.escrowStatus === 'released'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : p.escrowStatus === 'refunded'
                                    ? 'bg-gray-100 text-gray-600'
                                    : 'bg-amber-50 text-amber-800 border border-amber-200'
                              }`}>
                                {p.escrowStatus}
                              </span>
                            </div>

                            <div className="flex items-center justify-between gap-2 bg-gray-50 px-3 py-2 rounded-xl text-[11px]">
                              <div className="min-w-0">
                                <p className="font-semibold text-gray-900 truncate">{getFullName(p.renter)}</p>
                                <p className="text-[10px] text-gray-500 capitalize truncate">
                                  {p.paymentMethod}{p.renter?.email ? ` · ${p.renter.email}` : ''}
                                </p>
                              </div>
                              <span className="font-bold text-xs text-gray-900 shrink-0">
                                Rs {(p.amount || 0).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Desktop Escrow Table (>= md) */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                            <tr>
                              <th className="p-4">Transaction ID</th>
                              <th className="p-4">Renter</th>
                              <th className="p-4">Equipment</th>
                              <th className="p-4">Channel</th>
                              <th className="p-4">Amount</th>
                              <th className="p-4 text-right">Escrow Status</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            {payments.map((p) => (
                              <tr key={p._id} className="hover:bg-gray-50/70">
                                <td className="p-4 font-mono text-[11px] font-semibold text-gray-800">{p.transactionId}</td>
                                <td className="p-4">
                                  <p className="font-semibold text-gray-900">{getFullName(p.renter)}</p>
                                  <p className="text-[11px] text-gray-400">{p.renter?.email}</p>
                                </td>
                                <td className="p-4 text-gray-700">{p.booking?.equipment?.title || 'Rental Booking'}</td>
                                <td className="p-4 capitalize font-medium text-gray-700">{p.paymentMethod}</td>
                                <td className="p-4 font-bold text-gray-900">Rs {(p.amount || 0).toLocaleString()}</td>
                                <td className="p-4 text-right">
                                  <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold capitalize ${
                                    p.escrowStatus === 'released'
                                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                      : p.escrowStatus === 'refunded'
                                        ? 'bg-gray-100 text-gray-600'
                                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                                  }`}>
                                    {p.escrowStatus}
                                  </span>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          )}

          {/* ===================== SECTION 5: DISPUTES ===================== */}
          {activeSection === 'disputes' && (
            <div className="space-y-4">
              {disputesLoading ? (
                <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 p-10 text-center text-xs text-gray-400">
                  Loading disputes...
                </div>
              ) : disputes.length === 0 ? (
                <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 p-10 text-center text-xs text-gray-500">
                  🎉 No open disputes or active escrow interventions needed!
                </div>
              ) : (
                disputes.map((d) => (
                  <div key={d._id} className="bg-white rounded-2xl sm:rounded-3xl border border-amber-200 p-4 sm:p-6 shadow-2xs space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-gray-100 pb-3">
                      <div className="min-w-0">
                        <span className="bg-amber-100 text-amber-900 text-[10px] font-bold px-2.5 py-0.5 rounded-full uppercase">
                          {(d.status || 'Disputed').replace(/_/g, ' ')}
                        </span>
                        <h3 className="font-bold text-sm text-gray-900 mt-1">{d.equipment?.title || 'Equipment Rental'}</h3>
                      </div>
                      <span className="self-start sm:self-auto text-xs font-bold text-gray-900 bg-gray-100 px-3 py-1 rounded-full shrink-0">
                        Escrow: Rs {(d.totalAmount || 0).toLocaleString()}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 text-xs text-gray-600 bg-gray-50 p-3.5 sm:p-4 rounded-2xl">
                      <div className="min-w-0">
                        <span className="font-semibold text-gray-900 block">Renter</span>
                        <p className="truncate">{getFullName(d.renter)} {d.renter?.username && <span className="text-indigo-600">@{d.renter.username}</span>}</p>
                        <p className="text-gray-400 break-all">{d.renter?.email}{d.renter?.phone ? ` · ${d.renter.phone}` : ''}</p>
                      </div>
                      <div className="min-w-0">
                        <span className="font-semibold text-gray-900 block">Owner</span>
                        <p className="truncate">{getFullName(d.owner)} {d.owner?.username && <span className="text-indigo-600">@{d.owner.username}</span>}</p>
                        <p className="text-gray-400 break-all">{d.owner?.email}{d.owner?.phone ? ` · ${d.owner.phone}` : ''}</p>
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                        Admin Resolution Note (optional)
                      </label>
                      <input
                        type="text"
                        placeholder="Record reason for refund or escrow release..."
                        value={resolutionNotes[d._id] || ''}
                        onChange={(e) => setResolutionNotes((prev) => ({ ...prev, [d._id]: e.target.value }))}
                        className="w-full px-3.5 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:bg-white focus:border-gray-900 focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-col sm:flex-row justify-end gap-2.5 pt-1">
                      <button
                        onClick={() => handleResolveDispute(d._id, 'refund_renter')}
                        className="w-full sm:w-auto px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl border border-gray-300"
                      >
                        Refund Renter (Cancel)
                      </button>
                      <button
                        onClick={() => handleResolveDispute(d._id, 'release_owner')}
                        className="w-full sm:w-auto px-4 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-xs"
                      >
                        Release Escrow to Owner
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* ===================== SECTION 6: REVIEWS ===================== */}
          {activeSection === 'reviews' && (
            <div className="space-y-4">
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0 text-xs">
                {[
                  { id: 'all', label: 'All Reviews' },
                  { id: 'published', label: 'Published' },
                  { id: 'hidden', label: 'Hidden' },
                  { id: 'low_rating', label: 'Low Ratings (1–2 ★)' }
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => {
                      setReviewFilter(f.id);
                      setReviewsPage(1);
                    }}
                    className={`shrink-0 px-3.5 py-1.5 rounded-full font-semibold transition-all ${
                      reviewFilter === f.id
                        ? 'bg-gray-900 text-white'
                        : 'bg-white border border-gray-200 text-gray-600 hover:bg-gray-100'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>

              <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 overflow-hidden shadow-2xs">
                {reviewsLoading ? (
                  <div className="p-10 text-center text-xs text-gray-400">Loading reviews...</div>
                ) : reviewsData.items.length === 0 ? (
                  <div className="p-10 text-center text-xs text-gray-500">No reviews found for this filter.</div>
                ) : (
                  <>
                    <div className="divide-y divide-gray-100">
                      {reviewsData.items.map((rev) => (
                        <div key={rev._id} className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 ${!rev.isPublished ? 'bg-gray-50/90 opacity-75' : ''}`}>
                          <div className="space-y-2 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-700 font-bold px-2.5 py-0.5 rounded-full">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                                {rev.overallRating} / 5
                              </span>
                              <span className="font-semibold text-gray-900">{getFullName(rev.reviewer)}</span>
                              <span className="text-gray-400">→</span>
                              <span className="font-semibold text-gray-900">{getFullName(rev.reviewee)}</span>
                              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                rev.isPublished ? 'bg-emerald-50 text-emerald-700' : 'bg-red-100 text-red-700'
                              }`}>
                                {rev.isPublished ? 'Published' : 'Hidden'}
                              </span>
                            </div>
                            {rev.equipment?.title && (
                              <p className="text-[11px] text-indigo-600 font-medium">Gear: {rev.equipment.title}</p>
                            )}
                            <p className="text-xs text-gray-700 leading-relaxed">{rev.comment}</p>
                            <p className="text-[10px] text-gray-400">
                              {rev.createdAt ? new Date(rev.createdAt).toLocaleString() : ''}
                            </p>
                          </div>

                          <button
                            onClick={() => handleToggleReviewVisibility(rev)}
                            className={`w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors ${
                              rev.isPublished
                                ? 'bg-red-50 hover:bg-red-100 text-red-700 border border-red-200'
                                : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            }`}
                          >
                            {rev.isPublished ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            <span>{rev.isPublished ? 'Hide Review' : 'Restore Review'}</span>
                          </button>
                        </div>
                      ))}
                    </div>
                    {renderPagination(reviewsData.page, reviewsData.totalPages, reviewsData.total, setReviewsPage)}
                  </>
                )}
              </div>
            </div>
          )}
          {/* ===================== SECTION 7: SUPPORT INBOX ===================== */}
          {activeSection === 'messages' && (
            <AdminMessagesPanel
              initialUser={messageTargetUser}
              onClearInitialUser={() => setMessageTargetUser(null)}
              onUnreadChange={handleUnreadMessagesChange}
            />
          )}
          </div>
        </div>
      </div>

      {/* USER INSPECTOR MODAL */}
      {inspectUser && (
        <div
          onClick={() => setInspectUser(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-12 h-12 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-sm overflow-hidden shrink-0">
                  {inspectUser.avatar ? (
                    <img src={inspectUser.avatar} alt={getFullName(inspectUser)} className="w-full h-full object-cover" />
                  ) : (
                    <span>{getInitials(inspectUser)}</span>
                  )}
                </div>
                <div className="min-w-0">
                  <h3 className="font-bold text-base text-gray-900 truncate">{getFullName(inspectUser)}</h3>
                  {inspectUser.username && (
                    <p className="text-xs text-indigo-600 font-semibold truncate">@{inspectUser.username}</p>
                  )}
                </div>
              </div>
              <button onClick={() => setInspectUser(null)} className="p-1 text-gray-400 hover:text-gray-800 rounded-full hover:bg-gray-100 shrink-0">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-gray-50 p-4 rounded-2xl border border-gray-200">
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Email</span>
                <p className="font-semibold text-gray-900 break-all">{inspectUser.email}</p>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Phone</span>
                <p className="font-semibold text-gray-900">{inspectUser.phone || '—'}</p>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Listings / Orders</span>
                <p className="font-semibold text-gray-900">{inspectUser.listingsCount || 0} gear · {inspectUser.bookingsCount || 0} orders</p>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Escrow Balance</span>
                <p className="font-semibold text-gray-900">Rs {(inspectUser.escrowBalance || 0).toLocaleString()}</p>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Rating</span>
                <p className="font-semibold text-gray-900">{inspectUser.avgRating ? `★ ${inspectUser.avgRating}` : 'No ratings'}</p>
              </div>
              <div>
                <span className="text-gray-400 block text-[10px] uppercase font-semibold">Address</span>
                <p className="font-semibold text-gray-900">{inspectUser.address || '—'}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
              <Link
                to={`/user/${inspectUser._id}`}
                className="flex-1 min-w-[130px] py-2.5 px-3 bg-gray-100 hover:bg-gray-200 text-gray-900 rounded-xl flex items-center justify-center gap-1.5"
              >
                <ExternalLink className="w-3.5 h-3.5" /> Public Profile
              </Link>
              <button
                onClick={() => {
                  setMessageTargetUser(inspectUser);
                  setInspectUser(null);
                  setActiveSection('messages');
                }}
                className="flex-1 min-w-[130px] py-2.5 px-3 bg-gray-900 hover:bg-black text-white rounded-xl flex items-center justify-center gap-1.5"
              >
                <MessageSquare className="w-3.5 h-3.5" /> Send Notice
              </button>
              <button
                onClick={() => handleToggleVerify(inspectUser)}
                className="flex-1 min-w-[130px] py-2.5 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl"
              >
                {inspectUser.isVerified ? 'Revoke Badge' : 'Approve Badge'}
              </button>
              <button
                onClick={() => handleToggleSuspend(inspectUser)}
                className="flex-1 min-w-[130px] py-2.5 px-3 bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-xl"
              >
                {inspectUser.isSuspended ? 'Reinstate Account' : 'Suspend Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {confirmModal && (
        <div
          onClick={() => setConfirmModal(null)}
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl sm:rounded-3xl border border-gray-200 shadow-2xl max-w-sm w-full max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <button
                onClick={() => setConfirmModal(null)}
                className="text-gray-400 hover:text-gray-700 p-1 rounded-full hover:bg-gray-100"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <h3 className="text-base font-bold text-gray-900">{confirmModal.title}</h3>
              <p className="text-xs text-gray-500 mt-1 leading-relaxed">{confirmModal.subtitle}</p>
            </div>
            <div className="grid grid-cols-2 sm:flex sm:items-center sm:justify-end gap-2 pt-2 text-xs font-semibold">
              <button
                onClick={() => setConfirmModal(null)}
                className="px-4 py-2.5 sm:py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                className="px-4 py-2.5 sm:py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white shadow-sm"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;
