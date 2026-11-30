import React, { useState, useContext, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { UploadCloud, Check, Star, Sparkles, X, Image as ImageIcon } from 'lucide-react';
import axios from 'axios';
import LocationPickerMap from '../components/LocationPickerMap';
import { geocodeLocationText, lookupPakistanCoords } from '../utils/geoUtils';

const MAX_PHOTOS = 8;
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB

const compressImageToDataUrl = (file, maxDimension = 1200, quality = 0.78) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const img = new window.Image();
      img.onerror = () => reject(new Error('Invalid image format.'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

const ListEquipment = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const fileInputRef = useRef(null);

  const [title, setTitle] = useState('Sony A7 III Mirrorless Camera');
  const [category, setCategory] = useState('Photography');
  const [description, setDescription] = useState('Full-frame mirrorless with 28-70mm lens, 2 batteries, SD card and carry bag included.');
  const [location, setLocation] = useState('Gulberg III, Lahore');
  const [coordinates, setCoordinates] = useState({ lat: 31.5105, lng: 74.3490 });
  const [pinManuallySet, setPinManuallySet] = useState(false);
  const [dailyRate, setDailyRate] = useState(2500);
  const [weeklyRate, setWeeklyRate] = useState(14000);
  const [securityDeposit, setSecurityDeposit] = useState(10000);
  const [images, setImages] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const [processingPhotos, setProcessingPhotos] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const categories = [
    { name: 'Photography', icon: '📷' },
    { name: 'Power tools', icon: '🔧' },
    { name: 'Generators', icon: '⚡' },
    { name: 'Construction', icon: '🏗️' },
    { name: 'Audio / AV', icon: '🎙️' },
    { name: 'Tech', icon: '💻' }
  ];

  const handleFilesSelected = async (fileList) => {
    const files = Array.from(fileList || []);
    if (files.length === 0) return;

    setPhotoError('');
    const remainingSlots = MAX_PHOTOS - images.length;
    if (remainingSlots <= 0) {
      setPhotoError(`Maximum ${MAX_PHOTOS} photos allowed.`);
      return;
    }

    const filesToProcess = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setPhotoError(`Only ${remainingSlots} more photo(s) could be added (max ${MAX_PHOTOS}).`);
    }

    setProcessingPhotos(true);
    try {
      const validImages = [];
      for (const file of filesToProcess) {
        if (!file.type.startsWith('image/')) {
          setPhotoError('Only image files (JPG, PNG, WEBP) are allowed.');
          continue;
        }
        if (file.size > MAX_FILE_SIZE_BYTES) {
          setPhotoError(`"${file.name}" exceeds the 10MB limit.`);
          continue;
        }
        const dataUrl = await compressImageToDataUrl(file);
        validImages.push(dataUrl);
      }

      if (validImages.length > 0) {
        setImages((prev) => [...prev, ...validImages].slice(0, MAX_PHOTOS));
      }
    } catch (err) {
      setPhotoError(err.message || 'Could not process one or more photos.');
    } finally {
      setProcessingPhotos(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRemoveImage = (idx) => {
    setImages((prev) => prev.filter((_, i) => i !== idx));
    setPhotoError('');
  };

  const handleSetCover = (idx) => {
    setImages((prev) => {
      if (idx <= 0 || idx >= prev.length) return prev;
      const selected = prev[idx];
      return [selected, ...prev.filter((_, i) => i !== idx)];
    });
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    if (e.dataTransfer?.files?.length) {
      handleFilesSelected(e.dataTransfer.files);
    }
  };

  const handleLocationInputChange = (val) => {
    setLocation(val);
    setPinManuallySet(false);
    const quickMatch = lookupPakistanCoords(val, '');
    if (quickMatch) {
      setCoordinates({ lat: quickMatch.lat, lng: quickMatch.lng });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting || submitted || processingPhotos) return;

    const ownerId = user?.id || user?._id;
    if (!ownerId) {
      setError('Please sign in again before publishing a listing.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      let finalCoords = coordinates;
      let resolvedCity = location.split(',').pop()?.trim() || 'Pakistan';

      if (!pinManuallySet && location.trim()) {
        const geocoded = await geocodeLocationText(location.trim(), 2500);
        if (geocoded) {
          finalCoords = { lat: geocoded.lat, lng: geocoded.lng };
          if (geocoded.city) {
            resolvedCity = geocoded.city;
          }
        }
      } else {
        const matchedCity = lookupPakistanCoords(location, '');
        if (matchedCity?.city && !location.includes(',')) {
          resolvedCity = matchedCity.city;
        }
      }

      await axios.post('/api/equipment', {
        owner: ownerId,
        title,
        category,
        description,
        dailyRate: Number(dailyRate),
        weeklyRate: Number(weeklyRate),
        securityDeposit: Number(securityDeposit),
        images,
        location: {
          address: location.trim(),
          city: resolvedCity,
          coordinates: finalCoords
        },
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
          <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-xs text-gray-900">Equipment photos</h3>
              <span className="text-[11px] font-semibold text-gray-500">
                {images.length} / {MAX_PHOTOS} uploaded
              </span>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              multiple
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={`border-2 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all flex flex-col items-center justify-center ${
                isDragging
                  ? 'border-gray-900 bg-gray-100 scale-[1.01]'
                  : 'border-gray-200 hover:border-gray-400 bg-gray-50/70'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-100/60 text-amber-600 flex items-center justify-center mb-2">
                <UploadCloud className="w-6 h-6" />
              </div>
              <p className="text-xs font-semibold text-gray-800">
                {processingPhotos ? (
                  'Processing photos...'
                ) : (
                  <>
                    Drag & drop photos or <span className="text-gray-900 underline">browse</span>
                  </>
                )}
              </p>
              <p className="text-[10px] text-gray-400 mt-1">
                Up to {MAX_PHOTOS} photos · JPG, PNG, WEBP · Max 10MB each
              </p>
            </div>

            {photoError && (
              <p className="text-[11px] text-red-600 bg-red-50 px-3 py-2 rounded-xl border border-red-200 font-medium">
                {photoError}
              </p>
            )}

            {images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                {images.map((imgSrc, idx) => (
                  <div
                    key={idx}
                    className={`relative group rounded-2xl overflow-hidden border-2 aspect-[4/3] bg-gray-100 ${
                      idx === 0 ? 'border-gray-900' : 'border-gray-200'
                    }`}
                  >
                    <img
                      src={imgSrc}
                      alt={`Equipment photo ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                    {idx === 0 ? (
                      <span className="absolute top-1.5 left-1.5 bg-gray-900/90 text-white text-[9px] font-bold px-2 py-0.5 rounded-full">
                        Cover
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSetCover(idx)}
                        className="absolute bottom-1.5 left-1.5 bg-white/90 hover:bg-white text-gray-900 text-[9px] font-bold px-2 py-0.5 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        Set cover
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveImage(idx)}
                      aria-label={`Remove photo ${idx + 1}`}
                      className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-black/70 hover:bg-red-600 text-white flex items-center justify-center transition-colors"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Category Picker */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-3">
            <h3 className="font-bold text-xs text-gray-900">Category</h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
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
                  <span className="truncate">{cat.name}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Details Form */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 text-xs">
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

            <div className="space-y-3">
              <div>
                <label className="block text-gray-500 mb-1">Location</label>
                <input
                  type="text"
                  required
                  placeholder="e.g., F-7, Islamabad or Kamra Road, Attock"
                  value={location}
                  onChange={(e) => handleLocationInputChange(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                />
              </div>

              <LocationPickerMap
                locationText={location}
                onLocationTextChange={(addr) => {
                  setLocation(addr);
                }}
                coordinates={coordinates}
                onCoordinatesChange={(coords, manual = false) => {
                  setCoordinates(coords);
                  if (manual) setPinManuallySet(true);
                }}
              />
            </div>
          </div>

          {/* Pricing Form */}
          <div className="bg-white rounded-3xl border border-gray-200 p-5 sm:p-6 space-y-4 text-xs">
            <h3 className="font-bold text-xs text-gray-900">Pricing</h3>

            <div className="flex items-center justify-between gap-3">
              <label className="text-gray-600 font-medium">Per day</label>
              <div className="flex items-center gap-2 w-36 sm:w-48">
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

            <div className="flex items-center justify-between gap-3">
              <label className="text-gray-600 font-medium">Per week</label>
              <div className="flex items-center gap-2 w-36 sm:w-48">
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

            <div className="flex items-center justify-between gap-3">
              <label className="text-gray-600 font-medium">Security deposit</label>
              <div className="flex items-center gap-2 w-36 sm:w-48">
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
                <div className="h-36 bg-[#EFEFEF] flex items-center justify-center text-4xl relative overflow-hidden">
                  {images.length > 0 ? (
                    <>
                      <img src={images[0]} alt={title || 'Equipment preview'} className="w-full h-full object-cover" />
                      {images.length > 1 && (
                        <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[10px] font-semibold px-2 py-0.5 rounded-full flex items-center gap-1">
                          <ImageIcon className="w-3 h-3" />
                          {images.length} photos
                        </span>
                      )}
                    </>
                  ) : (
                    categories.find(c => c.name === category)?.icon || '📷'
                  )}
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
