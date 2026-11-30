import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { UploadCloud, Check, Star, Sparkles } from 'lucide-react';
import axios from 'axios';

const ListEquipment = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();

  const [title, setTitle] = useState('Sony A7 III Mirrorless Camera');
  const [category, setCategory] = useState('Photography');
  const [description, setDescription] = useState('Full-frame mirrorless with 28-70mm lens, 2 batteries, SD card and carry bag included.');
  const [location, setLocation] = useState('Gulberg III, Lahore');
  const [dailyRate, setDailyRate] = useState(2500);
  const [weeklyRate, setWeeklyRate] = useState(14000);
  const [securityDeposit, setSecurityDeposit] = useState(10000);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const categories = [
    { name: 'Photography', icon: '📷' },
    { name: 'Tools', icon: '🔧' },
    { name: 'Generators', icon: '⚡' },
    { name: 'Construction', icon: '🏗️' },
    { name: 'Audio / AV', icon: '🎙️' },
    { name: 'Tech', icon: '💻' }
  ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submitted) return;

    const ownerId = user?.id || user?._id;
    if (!ownerId) {
      setError('Please sign in again before publishing a listing.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await axios.post('/api/equipment', {
        owner: ownerId,
        title,
        category,
        description,
        dailyRate: Number(dailyRate),
        weeklyRate: Number(weeklyRate),
        securityDeposit: Number(securityDeposit),
        location: { address: location, city: location.split(',').pop()?.trim() || 'Lahore' },
        icon: categories.find(c => c.name === category)?.icon || '📷'
      });
      setSubmitted(true);
      setTimeout(() => {
        navigate('/home');
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to publish listing. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 lg:px-8 py-6">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">List your equipment</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Listing Form (Matching rentedge_8_list_equipment.png) */}
        <form onSubmit={handleSubmit} className="lg:col-span-2 space-y-6">
          
          {/* Equipment Photos Upload */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-3">
            <h3 className="font-bold text-xs text-gray-900">Equipment photos</h3>
            
            <div className="border-2 border-dashed border-gray-200 hover:border-gray-400 bg-gray-50/70 rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center">
              <div className="w-12 h-12 rounded-2xl bg-amber-100/60 text-amber-600 flex items-center justify-center mb-2">
                📂
              </div>
              <p className="text-xs font-semibold text-gray-800">
                Drag & drop photos or <span className="text-gray-900 underline">browse</span>
              </p>
              <p className="text-[10px] text-gray-400 mt-1">Up to 8 photos · JPG, PNG · Max 10MB each</p>
            </div>
          </div>

          {/* Category Picker */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-3">
            <h3 className="font-bold text-xs text-gray-900">Category</h3>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat.name}
                  onClick={() => setCategory(cat.name)}
                  className={`p-3 rounded-xl border font-semibold flex items-center justify-center gap-2 transition-all ${
                    category === cat.name
                      ? 'bg-gray-100 border-gray-900 text-gray-900 shadow-2xs'
                      : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <span>{cat.icon}</span>
                  <span>{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Details Form */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4 text-xs">
            <h3 className="font-bold text-xs text-gray-900">Details</h3>
            
            <div>
              <label className="block text-gray-500 mb-1">Equipment name</label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-500 mb-1">Description</label>
              <textarea
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-gray-500 mb-1">Location</label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Pricing Form */}
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4 text-xs">
            <h3 className="font-bold text-xs text-gray-900">Pricing</h3>

            <div className="flex items-center justify-between gap-4">
              <label className="text-gray-600 font-medium">Per day</label>
              <div className="flex items-center gap-2 w-48">
                <span className="text-gray-400 font-semibold">Rs</span>
                <input
                  type="number"
                  required
                  value={dailyRate}
                  onChange={(e) => setDailyRate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="text-gray-600 font-medium">Per week</label>
              <div className="flex items-center gap-2 w-48">
                <span className="text-gray-400 font-semibold">Rs</span>
                <input
                  type="number"
                  required
                  value={weeklyRate}
                  onChange={(e) => setWeeklyRate(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-4">
              <label className="text-gray-600 font-medium">Security deposit</label>
              <div className="flex items-center gap-2 w-48">
                <span className="text-gray-400 font-semibold">Rs</span>
                <input
                  type="number"
                  value={securityDeposit}
                  onChange={(e) => setSecurityDeposit(e.target.value)}
                  className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none font-bold"
                />
              </div>
            </div>
          </div>

        </form>

        {/* Right Sidebar: Live Preview Card (Matching rentedge_8_list_equipment.png) */}
        <div>
          <div className="sticky top-20 space-y-4">
            
            <div className="bg-white rounded-3xl border border-gray-200 p-5 shadow-sm space-y-4">
              <span className="text-xs font-semibold text-gray-400">Live preview</span>

              {/* Card Container */}
              <div className="border border-gray-200 rounded-2xl overflow-hidden bg-white">
                <div className="h-36 bg-[#EFEFEF] flex items-center justify-center text-4xl">
                  {categories.find(c => c.name === category)?.icon || '📷'}
                </div>
                <div className="p-3.5 space-y-2 text-xs">
                  <h4 className="font-semibold text-gray-900 line-clamp-1">{title || 'Sony A7 III Mirrorless Camera'}</h4>
                  <p className="font-bold text-gray-900">
                    Rs {Number(dailyRate || 2500).toLocaleString()} <span className="font-normal text-gray-500 text-[11px]">/ day</span>
                  </p>
                  <p className="text-[11px] text-gray-500">{location || 'Gulberg III, Lahore'}</p>
                  <div className="flex gap-1.5 pt-1">
                    <span className="bg-gray-100 text-gray-700 text-[10px] px-2 py-0.5 rounded-full font-medium">{category}</span>
                    {user?.isVerified ? (
                      <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] px-2 py-0.5 rounded-full font-semibold">Verified ✓</span>
                    ) : (
                      <span className="bg-gray-100 text-gray-600 border border-gray-200 text-[10px] px-2 py-0.5 rounded-full font-medium">Unverified</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Listing Note */}
              <p className="text-[11px] text-gray-500 bg-amber-50/70 p-3 rounded-xl border border-amber-200/60 leading-tight">
                💡 Listings are reviewed within 24 hours. You earn when a rental is confirmed.
              </p>

              {error && (
                <p className="text-[11px] text-red-600 bg-red-50 p-3 rounded-xl border border-red-200 leading-tight font-medium">
                  {error}
                </p>
              )}

              {/* Publish Button */}
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting || submitted}
                className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md transition-all disabled:opacity-70 disabled:bg-emerald-600"
              >
                {submitted ? 'Listing Published ✓' : submitting ? 'Publishing...' : 'Publish listing'}
              </button>

            </div>

          </div>
        </div>

      </div>
    </div>
  );
};

export default ListEquipment;
