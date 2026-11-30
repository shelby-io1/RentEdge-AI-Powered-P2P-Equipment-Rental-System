import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import {
  ArrowLeft, CheckCircle2, Star, MessageSquare, Package, Calendar, Mail, Phone, MapPin, User as UserIcon, Settings, Loader2
} from 'lucide-react';
import axios from 'axios';

const getFullName = (u) =>
  [u?.firstName, u?.middleName, u?.lastName].filter(Boolean).join(' ') || 'User';

const getInitials = (u) =>
  `${u?.firstName?.[0] || 'U'}${u?.lastName?.[0] || ''}`.toUpperCase();

const UserProfile = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user: currentUser } = useContext(AuthContext);
  const currentUserId = currentUser?._id || currentUser?.id;

  const [profile, setProfile] = useState(null);
  const [equipment, setEquipment] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [activeTab, setActiveTab] = useState('gear'); // 'gear' | 'reviews'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const fetchPublicProfile = async () => {
      setLoading(true);
      setError('');
      setSelectedCategory('All');
      try {
        const res = await axios.get(`/api/users/${id}/public`);
        setProfile(res.data.profile);
        setEquipment(Array.isArray(res.data.equipment) ? res.data.equipment : []);
        setReviews(Array.isArray(res.data.reviews) ? res.data.reviews : []);
      } catch (err) {
        setError(err.response?.data?.message || 'Could not load user profile.');
      } finally {
        setLoading(false);
      }
    };

    fetchPublicProfile();
  }, [id]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 lg:px-8 py-16 flex flex-col items-center justify-center gap-3 text-xs text-gray-500">
        <Loader2 className="w-6 h-6 animate-spin text-gray-400" />
        <span>Loading profile...</span>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-gray-200 p-10 space-y-3 shadow-xs">
          <h2 className="text-lg font-bold text-gray-900">Profile Not Found</h2>
          <p className="text-xs text-gray-500">{error || 'This user profile does not exist.'}</p>
          <button
            onClick={() => navigate('/home')}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Home
          </button>
        </div>
      </div>
    );
  }

  const isOwnProfile = String(profile._id) === String(currentUserId);
  const categories = ['All', ...Array.from(new Set(equipment.map((item) => item.category).filter(Boolean)))];
  const filteredEquipment = selectedCategory === 'All'
    ? equipment
    : equipment.filter((item) => item.category === selectedCategory);

  const visibleDetails = [
    profile.email && { icon: Mail, label: 'Email', value: profile.email },
    profile.phone && { icon: Phone, label: 'Phone', value: profile.phone },
    profile.address && { icon: MapPin, label: 'Location', value: profile.address },
    profile.age && { icon: UserIcon, label: 'Age', value: `${profile.age} years` },
    profile.gender && { icon: UserIcon, label: 'Gender', value: profile.gender }
  ].filter(Boolean);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6 space-y-6">
      
      {/* Back Navigation */}
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 transition-colors"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      {/* Public Profile Header Card */}
      <div className="bg-white rounded-3xl border border-gray-200 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
          
          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-2xl overflow-hidden border-2 border-gray-900 shadow-md shrink-0">
              {profile.avatar ? (
                <img src={profile.avatar} alt={getFullName(profile)} className="w-full h-full object-cover" />
              ) : (
                <span>{getInitials(profile)}</span>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-gray-900">{getFullName(profile)}</h1>
                {profile.isVerified ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified ✓
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-2.5 py-0.5 rounded-full">
                    Unverified
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 text-xs">
                {profile.username && (
                  <span className="font-semibold text-indigo-600">@{profile.username}</span>
                )}
                <span className="inline-flex items-center gap-1 text-gray-500">
                  <Calendar className="w-3.5 h-3.5 text-gray-400" />
                  Member since {profile.memberSince || 'Jan 2026'}
                </span>
              </div>
            </div>
          </div>

          {/* Primary CTA */}
          <div className="flex items-center gap-2 shrink-0">
            {isOwnProfile ? (
              <Link
                to="/dashboard?tab=settings"
                className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
              >
                <Settings className="w-4 h-4" />
                <span>Edit Profile & Privacy</span>
              </Link>
            ) : (
              <button
                onClick={() =>
                  navigate('/messages', {
                    state: { recipient: profile }
                  })
                }
                className="inline-flex items-center gap-1.5 px-5 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-sm transition-all"
              >
                <MessageSquare className="w-4 h-4" />
                <span>Message {profile.firstName}</span>
              </button>
            )}
          </div>
        </div>

        {/* User-Approved Public Details (Only renders fields enabled in user's privacy settings) */}
        {visibleDetails.length > 0 && (
          <div className="flex flex-wrap gap-2.5 pt-4 border-t border-gray-100">
            {visibleDetails.map((detail, idx) => {
              const Icon = detail.icon;
              return (
                <div
                  key={idx}
                  className="inline-flex items-center gap-2 bg-gray-50 border border-gray-200 px-3.5 py-2 rounded-xl text-xs text-gray-700"
                >
                  <Icon className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  <span className="text-gray-400 font-medium">{detail.label}:</span>
                  <span className="font-semibold text-gray-900">{detail.value}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
          <div className="bg-[#F5F5F3] rounded-2xl p-4 border border-gray-200/70">
            <span className="text-[11px] text-gray-500 font-medium">Listed Gear</span>
            <p className="text-xl font-bold text-gray-900 mt-0.5">{equipment.length}</p>
          </div>
          <div className="bg-[#F5F5F3] rounded-2xl p-4 border border-gray-200/70">
            <span className="text-[11px] text-gray-500 font-medium">Completed Rentals</span>
            <p className="text-xl font-bold text-gray-900 mt-0.5">{profile.totalRentals || 0}</p>
          </div>
          <div className="bg-[#F5F5F3] rounded-2xl p-4 border border-gray-200/70">
            <span className="text-[11px] text-gray-500 font-medium">Rating</span>
            {profile.avgRating > 0 ? (
              <p className="text-xl font-bold text-gray-900 mt-0.5 flex items-center gap-1">
                <span>{profile.avgRating}</span>
                <Star className="w-4 h-4 fill-amber-400 text-amber-400" />
              </p>
            ) : (
              <p className="text-xs font-semibold text-emerald-700 mt-1.5">New Member ✨</p>
            )}
          </div>
          <div className="bg-[#F5F5F3] rounded-2xl p-4 border border-gray-200/70">
            <span className="text-[11px] text-gray-500 font-medium">Reviews</span>
            <p className="text-xl font-bold text-gray-900 mt-0.5">{reviews.length}</p>
          </div>
        </div>
      </div>

      {/* Tabs: Listed Gear | Reviews & Ratings */}
      <div className="flex items-center gap-2 border-b border-gray-200 text-xs font-semibold">
        <button
          onClick={() => setActiveTab('gear')}
          className={`pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'gear' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Package className="w-4 h-4" />
          <span>Listed Gear ({equipment.length})</span>
        </button>
        <button
          onClick={() => setActiveTab('reviews')}
          className={`pb-3 px-4 border-b-2 transition-all flex items-center gap-1.5 ${
            activeTab === 'reviews' ? 'border-gray-900 text-gray-900' : 'border-transparent text-gray-500 hover:text-gray-900'
          }`}
        >
          <Star className="w-4 h-4" />
          <span>Reviews & Ratings ({reviews.length})</span>
        </button>
      </div>

      {/* TAB 1: LISTED GEAR */}
      {activeTab === 'gear' && (
        <div className="space-y-5">
          {categories.length > 2 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs font-medium">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3.5 py-1.5 rounded-full border transition-all whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-gray-900 text-white border-gray-900 shadow-2xs font-semibold'
                      : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}

          {filteredEquipment.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-2">
              <Package className="w-8 h-8 text-gray-300 mx-auto" />
              <h3 className="text-sm font-bold text-gray-900">No gear listed yet</h3>
              <p className="text-xs text-gray-500">
                {profile.firstName} hasn&apos;t listed any equipment in this category yet.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
              {filteredEquipment.map((item) => (
                <Link
                  key={item._id}
                  to={`/equipment/${item._id}`}
                  className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col"
                >
                  <div className="h-44 bg-[#EFEFEF] relative flex items-center justify-center overflow-hidden">
                    {item.images && item.images.length > 0 ? (
                      <img
                        src={item.images[0]}
                        alt={item.title}
                        loading="lazy"
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <span className="text-5xl">{item.icon || '📷'}</span>
                    )}
                    <span className="absolute top-2.5 left-2.5 bg-white/90 backdrop-blur-xs text-gray-800 text-[10px] font-semibold px-2.5 py-0.5 rounded-full border border-gray-200">
                      {item.category}
                    </span>
                  </div>

                  <div className="p-4 flex flex-col justify-between flex-1">
                    <div>
                      <h3 className="font-semibold text-sm text-gray-900 group-hover:text-black line-clamp-1">
                        {item.title}
                      </h3>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {item.location?.address || item.location?.city || 'Pakistan'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between mt-4 pt-2 border-t border-gray-100">
                      <div className="text-xs font-bold text-gray-900">
                        Rs {item.dailyRate?.toLocaleString()}{' '}
                        <span className="font-normal text-gray-500 text-[11px]">/ day</span>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-gray-700 font-medium">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span>{item.rating || 4.9}</span>
                        <span className="text-gray-400">({item.totalReviews || 0})</span>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REVIEWS & RATINGS */}
      {activeTab === 'reviews' && (
        <div className="space-y-4">
          {reviews.length === 0 ? (
            <div className="bg-white rounded-3xl border border-gray-200 p-12 text-center space-y-2">
              <Star className="w-8 h-8 text-gray-300 mx-auto" />
              <h3 className="text-sm font-bold text-gray-900">No reviews yet</h3>
              <p className="text-xs text-gray-500">
                Completed rental reviews for {profile.firstName} will appear here.
              </p>
            </div>
          ) : (
            reviews.map((rev) => (
              <div key={rev._id} className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3 shadow-2xs">
                <div className="flex items-center justify-between gap-3">
                  <Link
                    to={rev.reviewer?._id ? `/user/${rev.reviewer._id}` : '#'}
                    className="flex items-center gap-3 group"
                  >
                    <div className="w-9 h-9 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
                      {rev.reviewer?.avatar ? (
                        <img src={rev.reviewer.avatar} alt={getFullName(rev.reviewer)} className="w-full h-full object-cover" />
                      ) : (
                        <span>{getInitials(rev.reviewer)}</span>
                      )}
                    </div>
                    <div>
                      <p className="text-xs font-bold text-gray-900 group-hover:underline">{getFullName(rev.reviewer)}</p>
                      {rev.reviewer?.username && (
                        <p className="text-[11px] text-indigo-600 font-medium">@{rev.reviewer.username}</p>
                      )}
                    </div>
                  </Link>

                  <div className="text-right">
                    <div className="inline-flex items-center gap-1 bg-amber-50 border border-amber-200 px-2.5 py-0.5 rounded-full text-xs font-bold text-amber-700">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{rev.overallRating}</span>
                    </div>
                    {rev.createdAt && (
                      <p className="text-[10px] text-gray-400 mt-1">
                        {new Date(rev.createdAt).toLocaleDateString()}
                      </p>
                    )}
                  </div>
                </div>

                {rev.equipment?.title && (
                  <span className="inline-block text-[11px] bg-gray-100 text-gray-600 font-medium px-2.5 py-0.5 rounded-full">
                    Rented: {rev.equipment.title}
                  </span>
                )}

                <p className="text-xs text-gray-700 leading-relaxed">{rev.comment}</p>
              </div>
            ))
          )}
        </div>
      )}

    </div>
  );
};

export default UserProfile;
