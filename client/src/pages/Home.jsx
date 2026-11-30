import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Star, Sparkles, Map as MapIcon, Grid as GridIcon, Search, ChevronLeft, ChevronRight, X
} from 'lucide-react';
import axios from 'axios';
import MapView from '../components/MapView';

// Sample fallback equipment matching rentedge_2_home_browse.png
const sampleEquipment = [
  {
    _id: 'eq1',
    title: 'Sony A7 III Camera',
    category: 'Photography',
    dailyRate: 2500,
    icon: '📷',
    images: ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'Gulberg, Lahore', city: 'Lahore', distanceKm: 2.3 },
    rating: 4.9,
    totalReviews: 23,
    isFeaturedForYou: true
  },
  {
    _id: 'eq2',
    title: 'Bosch Rotary Drill',
    category: 'Power tools',
    dailyRate: 800,
    icon: '🔧',
    images: ['https://images.unsplash.com/photo-1504148455328-c376907d081c?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'DHA Phase 5', city: 'Lahore', distanceKm: 1.1 },
    rating: 4.7,
    totalReviews: 41,
    isFeaturedForYou: true
  },
  {
    _id: 'eq3',
    title: 'Honda Generator 5kW',
    category: 'Generators',
    dailyRate: 3500,
    icon: '⚡',
    images: ['https://images.unsplash.com/photo-1590247819200-7521c77f0931?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'Model Town', city: 'Lahore', distanceKm: 3.8 },
    rating: 4.8,
    totalReviews: 17,
    isFeaturedForYou: true
  },
  {
    _id: 'eq4',
    title: 'Rode NT1 Mic Kit',
    category: 'Audio / AV',
    dailyRate: 1200,
    icon: '🎙️',
    images: ['https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'Johar Town', city: 'Lahore', distanceKm: 4.2 },
    rating: 5.0,
    totalReviews: 9,
    isFeaturedForYou: false
  },
  {
    _id: 'eq5',
    title: 'Concrete Mixer',
    category: 'Construction',
    dailyRate: 4000,
    icon: '🏗️',
    images: ['https://images.unsplash.com/photo-1581094288338-2314dddb7ece?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'Faisal Town', city: 'Lahore', distanceKm: 5.5 },
    rating: 4.6,
    totalReviews: 32,
    isFeaturedForYou: false
  },
  {
    _id: 'eq6',
    title: 'LED Studio Lights',
    category: 'Photography',
    dailyRate: 1800,
    icon: '💡',
    images: ['https://images.unsplash.com/photo-1527011046414-4781f1f94f8c?auto=format&fit=crop&w=800&q=80'],
    location: { address: 'Bahria Town', city: 'Lahore', distanceKm: 6.1 },
    rating: 4.8,
    totalReviews: 14,
    isFeaturedForYou: false
  }
];

const ITEMS_PER_PAGE = 18;

const Home = ({ searchTerm, setSearchTerm }) => {
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [equipmentList, setEquipmentList] = useState([]);
  const [mapEquipmentList, setMapEquipmentList] = useState([]);
  const [mapLoading, setMapLoading] = useState(false);
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'map'
  const [page, setPage] = useState(1);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const categories = ['All', 'Photography', 'Construction', 'Power tools', 'Generators', 'Audio / AV', 'Tech'];

  useEffect(() => {
    setPage(1);
  }, [selectedCategory, searchTerm]);

  useEffect(() => {
    fetchEquipment();
  }, [selectedCategory, searchTerm, page]);

  useEffect(() => {
    if (viewMode === 'map') {
      fetchAllMapEquipment();
    }
  }, [viewMode, selectedCategory, searchTerm]);

  const filterSampleEquipment = () => {
    let filtered = sampleEquipment;
    if (selectedCategory !== 'All') {
      filtered = filtered.filter(item =>
        item.category.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        selectedCategory.toLowerCase().includes(item.category.toLowerCase())
      );
    }
    if (searchTerm && searchTerm.trim() !== '') {
      const query = searchTerm.toLowerCase().trim();
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(query) ||
        item.category.toLowerCase().includes(query) ||
        (item.location?.address && item.location.address.toLowerCase().includes(query)) ||
        (item.location?.city && item.location.city.toLowerCase().includes(query))
      );
    }
    return filtered;
  };

  const fetchEquipment = async () => {
    setLoading(true);
    try {
      const res = await axios.get('/api/equipment', {
        params: {
          category: selectedCategory,
          search: searchTerm,
          page,
          limit: ITEMS_PER_PAGE
        }
      });

      if (res.data && Array.isArray(res.data.items)) {
        setEquipmentList(res.data.items);
        setTotalItems(res.data.total ?? res.data.items.length);
        setTotalPages(res.data.totalPages ?? 1);
      } else if (Array.isArray(res.data)) {
        setEquipmentList(res.data);
        setTotalItems(res.data.length);
        setTotalPages(1);
      }
    } catch (err) {
      const filtered = filterSampleEquipment();
      setEquipmentList(filtered);
      setTotalItems(filtered.length);
      setTotalPages(1);
    } finally {
      setLoading(false);
    }
  };

  const fetchAllMapEquipment = async () => {
    setMapLoading(true);
    try {
      const res = await axios.get('/api/equipment', {
        params: {
          category: selectedCategory,
          search: searchTerm
        }
      });
      if (Array.isArray(res.data)) {
        setMapEquipmentList(res.data);
      } else if (res.data && Array.isArray(res.data.items)) {
        setMapEquipmentList(res.data.items);
      }
    } catch (err) {
      setMapEquipmentList(filterSampleEquipment());
    } finally {
      setMapLoading(false);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages || newPage === page) return;
    setPage(newPage);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i += 1) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (page > 3) pages.push('...');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (page < totalPages - 2) pages.push('...');
    pages.push(totalPages);
    return pages;
  };

  const startIndex = totalItems === 0 ? 0 : (page - 1) * ITEMS_PER_PAGE + 1;
  const endIndex = Math.min(page * ITEMS_PER_PAGE, totalItems);

  return (
    <div className="max-w-7xl mx-auto px-4 lg:px-8 py-6">
      
      {/* Hero Section (Centered Flagship) */}
      <div className="text-center mb-6 pt-4">
        <h1 className="text-4xl sm:text-5xl lg:text-[54px] font-extrabold text-gray-900 leading-[1.1] tracking-tight">
          Find equipment near you
        </h1>
        <p className="text-sm sm:text-base text-gray-500 mt-2.5">
          Rent from verified owners in Lahore, Karachi, Islamabad and beyond
        </p>
      </div>

      {/* Wide Centered Marketplace Search Bar (Rounded Rectangle) */}
      <div className="max-w-5xl mx-auto mb-6">
        <div className="relative flex items-center bg-white border border-gray-200 rounded-2xl shadow-sm hover:border-gray-300 focus-within:border-gray-900 focus-within:ring-2 focus-within:ring-gray-900/10 transition-all">
          <Search className="w-4 h-4 text-gray-400 absolute left-4 pointer-events-none" />
          <input
            type="text"
            value={searchTerm || ''}
            onChange={(e) => {
              if (setSearchTerm) setSearchTerm(e.target.value);
              setPage(1);
            }}
            placeholder="Search cameras, drills, generators, or city..."
            className="w-full pl-11 pr-11 py-3.5 bg-transparent text-xs sm:text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none"
          />
          {searchTerm && searchTerm.trim() !== '' && (
            <button
              type="button"
              onClick={() => {
                if (setSearchTerm) setSearchTerm('');
                setPage(1);
              }}
              aria-label="Clear search"
              className="absolute right-3 p-1.5 rounded-xl text-gray-400 hover:text-gray-900 hover:bg-gray-100 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Category Pills Header & View Toggle */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0 w-full sm:w-auto text-xs font-medium">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => {
                setSelectedCategory(cat);
                setPage(1);
              }}
              className={`px-4 py-2 rounded-full border transition-all whitespace-nowrap ${
                selectedCategory === cat
                  ? 'bg-gray-900 text-white border-gray-900 shadow-sm font-semibold'
                  : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
          <button
            onClick={() => setViewMode(viewMode === 'grid' ? 'map' : 'grid')}
            className="flex items-center gap-1.5 bg-white border border-gray-200 hover:border-gray-300 text-xs font-medium px-3.5 py-2 rounded-full shadow-2xs text-gray-700"
          >
            {viewMode === 'grid' ? <MapIcon className="w-3.5 h-3.5" /> : <GridIcon className="w-3.5 h-3.5" />}
            <span>{viewMode === 'grid' ? 'Map view' : 'Grid view'}</span>
          </button>
        </div>
      </div>

      {/* "For You" AI Banner (Matching rentedge_2_home_browse.png) */}
      <div className="bg-[#F0EFF0] border border-gray-200/60 rounded-2xl p-4 mb-5 flex items-center gap-3">
        <div className="w-8 h-8 rounded-lg bg-gray-900 flex items-center justify-center shrink-0">
          <Sparkles className="w-4 h-4 text-white" />
        </div>
        <p className="text-xs text-gray-700 font-medium">
          <span className="font-bold text-gray-900">For you</span> — Based on your past rentals, we think you'll love these picks
        </p>
      </div>

      {/* Listing Count & Active Search Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4 text-xs text-gray-500">
        <p>
          {viewMode === 'map' ? (
            mapLoading ? (
              'Loading all gear locations...'
            ) : mapEquipmentList.length > 0 ? (
              <>
                Showing all <span className="font-semibold text-gray-900">{mapEquipmentList.length.toLocaleString()}</span> listings on map
                <span className="text-gray-400"> · Click any price pin for details</span>
              </>
            ) : (
              '0 listings found on map'
            )
          ) : loading ? (
            'Loading equipment...'
          ) : totalItems > 0 ? (
            <>
              Showing <span className="font-semibold text-gray-900">{startIndex}–{endIndex}</span> of{' '}
              <span className="font-semibold text-gray-900">{totalItems.toLocaleString()}</span> listings
              <span className="text-gray-400"> · Newest first</span>
            </>
          ) : (
            '0 listings found'
          )}
        </p>

        {searchTerm && searchTerm.trim() !== '' && (
          <div className="inline-flex items-center gap-1.5 bg-gray-900 text-white px-3 py-1 rounded-full text-[11px] font-medium">
            <span>Search: &ldquo;{searchTerm}&rdquo;</span>
            {setSearchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="hover:text-gray-300 transition-colors"
                title="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        )}
      </div>

      {/* Equipment Cards Grid */}
      {loading && equipmentList.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse">
              <div className="h-44 bg-gray-200" />
              <div className="p-4 space-y-2.5">
                <div className="h-4 bg-gray-200 rounded w-3/4" />
                <div className="h-3 bg-gray-100 rounded w-1/2" />
                <div className="h-3 bg-gray-100 rounded w-1/3 mt-4" />
              </div>
            </div>
          ))}
        </div>
      ) : equipmentList.length === 0 ? (
        <div className="py-12 px-6 text-center space-y-3 bg-white rounded-3xl border border-gray-200 shadow-2xs my-4">
          <div className="w-12 h-12 rounded-full bg-gray-100 flex items-center justify-center mx-auto text-gray-400">
            <Search className="w-6 h-6 text-gray-400" />
          </div>
          <h3 className="font-bold text-sm text-gray-900">No equipment found</h3>
          <p className="text-xs text-gray-500 max-w-sm mx-auto leading-relaxed">
            No equipment items matched your search query or category filter. Try clearing your filters to view all available listings.
          </p>
          <div className="pt-2 flex items-center justify-center gap-2">
            <button
              onClick={() => {
                setSelectedCategory('All');
                if (setSearchTerm) setSearchTerm('');
                setPage(1);
              }}
              className="px-4 py-2 bg-gray-900 hover:bg-black text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
            >
              Reset Filters
            </button>
          </div>
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {equipmentList.map((item) => (
              <Link
                key={item._id}
                to={`/equipment/${item._id}`}
                className="group bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 flex flex-col"
              >
                {/* Image / Thumbnail Container */}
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
                </div>

                {/* Card Body */}
                <div className="p-4 flex flex-col justify-between flex-1">
                  <div>
                    <h3 className="font-semibold text-sm text-gray-900 group-hover:text-black line-clamp-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {item.location?.address || 'Lahore'} · {item.location?.distanceKm || 2.3} km
                    </p>
                    {item.owner?.username && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          if (item.owner?._id) navigate(`/user/${item.owner._id}`);
                        }}
                        className="text-[11px] text-indigo-600 hover:text-indigo-800 hover:underline font-semibold mt-1 inline-block"
                      >
                        @{item.owner.username}
                      </button>
                    )}
                  </div>

                  <div className="flex items-center justify-between mt-4 pt-2 border-t border-gray-100">
                    <div className="text-xs font-bold text-gray-900">
                      Rs {item.dailyRate?.toLocaleString()} <span className="font-normal text-gray-500 text-[11px]">/ day</span>
                    </div>
                    <div className="flex items-center gap-1 text-xs text-gray-700 font-medium">
                      <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                      <span>{item.rating || 4.9}</span>
                      <span className="text-gray-400">({item.totalReviews || 23})</span>
                    </div>
                  </div>
                </div>
              </Link>
            ))}
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-1.5 text-xs font-semibold">
              <button
                onClick={() => handlePageChange(page - 1)}
                disabled={page <= 1}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>

              {getPageNumbers().map((num, idx) =>
                num === '...' ? (
                  <span key={`ellipsis-${idx}`} className="px-2 py-2 text-gray-400">
                    ...
                  </span>
                ) : (
                  <button
                    key={num}
                    onClick={() => handlePageChange(num)}
                    className={`min-w-[36px] px-3 py-2 rounded-xl border transition-all ${
                      page === num
                        ? 'bg-gray-900 text-white border-gray-900 shadow-xs'
                        : 'bg-white text-gray-700 border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {num}
                  </button>
                )
              )}

              <button
                onClick={() => handlePageChange(page + 1)}
                disabled={page >= totalPages}
                className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-white border border-gray-200 text-gray-700 hover:border-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                <span>Next</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      ) : (
        <MapView
          equipmentList={mapEquipmentList.length > 0 || !mapLoading ? mapEquipmentList : equipmentList}
          loading={mapLoading}
        />
      )}

    </div>
  );
};

export default Home;
