import React, { useState, useEffect, useContext } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Star, ShieldCheck, CheckCircle2, MapPin, ChevronRight, Calendar as CalendarIcon, Info, MessageSquare } from 'lucide-react';
import axios from 'axios';

const EquipmentDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useContext(AuthContext);
  const currentUserId = user?._id || user?.id;

  const [item, setItem] = useState({
    _id: id || 'eq1',
    title: 'Sony A7 III Full-Frame Mirrorless',
    category: 'Photography',
    subcategory: 'Cameras',
    dailyRate: 2500,
    weeklyRate: 14000,
    securityDeposit: 2000,
    description: 'Sony A7 III with 28-70mm kit lens. Perfect for events, weddings, and commercial shoots. Includes 2x batteries, SD card, and carry bag. Available for pickup or delivery in Lahore.',
    images: [
      'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=800&q=80'
    ],
    specsTags: ['Full-frame', '24MP', '4K video', 'Includes lens', 'Carry bag'],
    rating: 4.9,
    totalReviews: 23,
    location: { address: 'Gulberg, Lahore', city: 'Lahore' },
    owner: {
      _id: 'owner1',
      firstName: 'Ahmed',
      lastName: 'Hassan',
      avgRating: 4.8,
      totalRentals: 41,
      isVerified: true
    }
  });

  const [selectedDays, setSelectedDays] = useState(3);
  const [selectedDates, setSelectedDates] = useState(['6', '7', '8']); // May 6 - May 8
  const [activeImageIndex, setActiveImageIndex] = useState(0);

  useEffect(() => {
    setActiveImageIndex(0);
    fetchDetail();
  }, [id]);

  const fetchDetail = async () => {
    try {
      const res = await axios.get(`/api/equipment/${id}`);
      if (res.data) setItem(res.data);
    } catch (err) {
      // Keep sample mock
    }
  };

  const dailyRate = item.dailyRate || 2500;
  const subtotal = dailyRate * selectedDays;
  const serviceFee = 375;
  const totalAmount = subtotal + serviceFee;

  const handleReserve = () => {
    navigate('/booking', {
      state: {
        equipment: item,
        selectedDays,
        subtotal,
        serviceFee,
        totalAmount
      }
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      
      {/* Breadcrumb Navigation (Matching rentedge_3_equipment_detail.png) */}
      <div className="flex items-center gap-1.5 text-xs text-gray-500 mb-6">
        <Link to="/" className="hover:text-gray-900">RentEdge</Link>
        <ChevronRight className="w-3 h-3" />
        <span>{item.category || 'Photography'}</span>
        <ChevronRight className="w-3 h-3" />
        <span>Cameras</span>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-900 font-medium truncate">{item.title}</span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Main Details */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Main Hero Image */}
          <div className="h-80 sm:h-96 bg-[#EFEFEF] rounded-3xl border border-gray-200 overflow-hidden flex items-center justify-center relative">
            {item.images && item.images.length > 0 ? (
              <img
                src={item.images[activeImageIndex] || item.images[0]}
                alt={item.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-6xl">{item.icon || '📷'}</span>
            )}
            {item.images && item.images.length > 1 && (
              <span className="absolute bottom-3 right-3 bg-black/70 text-white text-[11px] font-semibold px-2.5 py-1 rounded-full">
                {activeImageIndex + 1} / {item.images.length}
              </span>
            )}
          </div>

          {/* Image Thumbnails */}
          {item.images && item.images.length > 1 && (
            <div className="flex gap-3 overflow-x-auto pb-1">
              {item.images.map((imgUrl, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveImageIndex(idx)}
                  className={`w-20 h-16 shrink-0 bg-[#EFEFEF] rounded-xl overflow-hidden transition-all border-2 ${
                    activeImageIndex === idx
                      ? 'border-gray-900 ring-1 ring-gray-900'
                      : 'border-gray-200 opacity-75 hover:opacity-100'
                  }`}
                >
                  <img src={imgUrl} alt={`${item.title} photo ${idx + 1}`} className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}

          {/* Title & Location Header */}
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{item.title}</h1>
            <div className="flex items-center gap-3 text-xs text-gray-600 mt-2">
              <span className="flex items-center gap-1 font-semibold text-gray-900">
                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                {item.rating || 4.9}
              </span>
              <span>·</span>
              <span>{item.totalReviews || 23} reviews</span>
              <span>·</span>
              <span className="flex items-center gap-1">
                <MapPin className="w-3.5 h-3.5 text-gray-400" />
                {item.location?.address || 'Gulberg, Lahore'}
              </span>
            </div>
          </div>

          {/* Owner Profile Card (Matching rentedge_3_equipment_detail.png) */}
          <div className="bg-gray-100/70 border border-gray-200 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
            <Link
              to={item.owner?._id ? `/user/${item.owner._id}` : '#'}
              className="flex items-center gap-3 group"
            >
              <div className="w-11 h-11 rounded-full bg-gray-300 flex items-center justify-center font-bold text-sm text-gray-800 border border-gray-400 overflow-hidden shrink-0 group-hover:ring-2 group-hover:ring-gray-900 transition-all">
                {item.owner?.avatar ? (
                  <img src={item.owner.avatar} alt={item.owner.firstName} className="w-full h-full object-cover" />
                ) : (
                  <span>{item.owner?.firstName?.[0]}{item.owner?.lastName?.[0]}</span>
                )}
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h4 className="font-semibold text-sm text-gray-900 group-hover:underline">
                    {[item.owner?.firstName, item.owner?.middleName, item.owner?.lastName].filter(Boolean).join(' ')}
                  </h4>
                  {item.owner?.username && (
                    <span className="text-xs font-semibold text-indigo-600 group-hover:underline">@{item.owner.username}</span>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  Owner · ★ {item.owner?.avgRating || 5.0} · {item.owner?.totalRentals || 0} rentals
                </p>
              </div>
            </Link>
            <div className="flex items-center gap-2">
              {item.owner?._id && String(item.owner._id) !== String(currentUserId) && (
                <button
                  onClick={() =>
                    navigate('/messages', {
                      state: {
                        recipient: item.owner,
                        equipment: {
                          _id: item._id,
                          title: item.title,
                          dailyRate: item.dailyRate,
                          images: item.images
                        }
                      }
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-semibold bg-gray-900 hover:bg-black text-white px-3.5 py-1.5 rounded-full shadow-xs transition-all"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  <span>Message Owner</span>
                </button>
              )}
              {item.owner?.isVerified ? (
                <div className="flex items-center gap-1 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-full">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified ✓
                </div>
              ) : (
                <div className="flex items-center gap-1 text-xs font-semibold text-gray-600 bg-gray-100 border border-gray-200 px-3 py-1.5 rounded-full">
                  Unverified
                </div>
              )}
            </div>
          </div>

          {/* Specs Tags */}
          <div className="flex flex-wrap gap-2">
            {item.specsTags?.map((tag, idx) => (
              <span key={idx} className="bg-gray-200/60 text-gray-800 text-xs font-medium px-3.5 py-1.5 rounded-full">
                {tag}
              </span>
            ))}
          </div>

          {/* Description */}
          <div className="text-xs sm:text-sm text-gray-600 leading-relaxed pt-2 border-t border-gray-200">
            <p>{item.description}</p>
          </div>

        </div>

        {/* Right Sidebar: Pricing & Calendar Card (Matching rentedge_3_equipment_detail.png) */}
        <div>
          <div className="sticky top-20 bg-white rounded-3xl border border-gray-200 p-6 shadow-sm space-y-5">
            
            {/* Price Header */}
            <div>
              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-bold text-gray-900">Rs {dailyRate.toLocaleString()}</span>
                <span className="text-xs text-gray-500">per day · min. 1 day</span>
              </div>
            </div>

            {/* Interactive Date Picker Calendar (May 2025 Mock matching screenshot 3) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-semibold text-gray-900">
                <span>Select dates (May 2025)</span>
                <span className="text-gray-400 font-normal">3 days selected</span>
              </div>
              
              <div className="border border-gray-200 rounded-2xl p-3 bg-gray-50 text-xs">
                <div className="grid grid-cols-7 text-center font-medium text-gray-400 mb-2 text-[10px]">
                  <span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span><span>Su</span>
                </div>
                <div className="grid grid-cols-7 text-center gap-1">
                  {[1, 2, 3, 4, 5].map(d => (
                    <span key={d} className="py-1.5 text-gray-400 opacity-35 line-through text-[11px] font-normal">{d}</span>
                  ))}
                  {[6, 7, 8].map(d => (
                    <button
                      key={d}
                      onClick={() => setSelectedDays(3)}
                      className="py-1.5 bg-gray-900 text-white font-bold rounded-lg text-[11px] shadow-2xs"
                    >
                      {d}
                    </button>
                  ))}
                  {[9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31].map(d => (
                    <span key={d} className="py-1.5 text-gray-900 font-medium hover:bg-gray-900 hover:text-white rounded-lg text-[11px] cursor-pointer transition-all">
                      {d}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Math Breakdown */}
            <div className="space-y-2 text-xs pt-3 border-t border-gray-100">
              <div className="flex justify-between text-gray-600">
                <span>Rs {dailyRate.toLocaleString()} × {selectedDays} days</span>
                <span>Rs {subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-gray-600">
                <span>Service fee</span>
                <span>Rs {serviceFee}</span>
              </div>
              <div className="flex justify-between font-bold text-sm text-gray-900 pt-2 border-t border-gray-200">
                <span>Total</span>
                <span>Rs {totalAmount.toLocaleString()}</span>
              </div>
            </div>

            {/* Reserve CTA */}
            <button
              onClick={handleReserve}
              className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md transition-all"
            >
              Reserve now
            </button>

            <p className="text-center text-[11px] text-gray-500 flex items-center justify-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Payment held in escrow until confirmed</span>
            </p>

          </div>
        </div>

      </div>
    </div>
  );
};

export default EquipmentDetail;
