import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { 
  Zap, ShieldCheck, Sparkles, MapPin, CheckCircle2, ArrowRight, Lock, 
  MessageSquare, Star, Camera, Wrench, Cpu, Compass, TrendingUp, Users 
} from 'lucide-react';

const Landing = () => {
  const { user } = useContext(AuthContext);
  const categories = [
    { name: 'Photography', icon: '📷', items: '140+ listings', border: 'border-gray-200' },
    { name: 'Generators', icon: '⚡', items: '85+ listings', border: 'border-gray-200' },
    { name: 'Power tools', icon: '🔧', items: '210+ listings', border: 'border-gray-200' },
    { name: 'Construction', icon: '🏗️', items: '60+ listings', border: 'border-gray-200' },
    { name: 'Audio / AV', icon: '🎙️', items: '95+ listings', border: 'border-gray-200' },
    { name: 'Tech & Drones', icon: '💻', items: '110+ listings', border: 'border-gray-200' }
  ];

  const featuredGear = [
    {
      id: 'eq1',
      title: 'Sony Alpha A7 IV Mirrorless Camera',
      location: 'COMSATS Road, Attock',
      price: 'Rs 4,500 / day',
      rating: '4.9 ★ (18)',
      image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'eq2',
      title: 'DJI Mini 3 Pro Fly More Drone',
      location: 'Sector F-7/2, Islamabad',
      price: 'Rs 6,000 / day',
      rating: '5.0 ★ (12)',
      image: 'https://images.unsplash.com/photo-1527977966376-1c8408f9f108?auto=format&fit=crop&w=800&q=80'
    },
    {
      id: 'eq3',
      title: 'Honda Elemax 6.5kVA Generator',
      location: 'Saddar, Rawalpindi',
      price: 'Rs 5,500 / day',
      rating: '4.8 ★ (31)',
      image: 'https://images.unsplash.com/photo-1590247819200-7521c77f0931?auto=format&fit=crop&w=800&q=80'
    }
  ];

  return (
    <div className="space-y-16 pb-16">
      
      {/* NATIVE LANDING TOP BAR */}
      <header className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-4 sm:py-6 flex items-center justify-between gap-2">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg sm:text-xl tracking-tight text-gray-900 shrink-0">
          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-gray-900 text-white flex items-center justify-center shadow-md">
            <Zap className="w-4 h-4 sm:w-5 sm:h-5 fill-white" />
          </div>
          <span className="text-lg sm:text-2xl font-extrabold tracking-tight">RentEdge</span>
        </Link>

        <div className="flex items-center gap-1.5 sm:gap-3 text-[11px] sm:text-xs font-semibold shrink-0">
          <Link
            to="/login"
            className="text-gray-700 hover:text-gray-900 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl hover:bg-gray-200/60 transition-colors"
          >
            Sign in
          </Link>
          <Link
            to="/admin-login"
            className="inline-flex items-center gap-1 sm:gap-1.5 text-gray-800 hover:text-black bg-white hover:bg-gray-100 border border-gray-200 px-2.5 sm:px-4 py-1.5 sm:py-2 rounded-xl transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Admin</span>
          </Link>
          <Link
            to="/signup"
            className="bg-gray-900 hover:bg-black text-white px-3 sm:px-5 py-1.5 sm:py-2.5 rounded-xl font-semibold transition-all shadow-md"
          >
            Sign up
          </Link>
        </div>
      </header>

      {/* 1. HERO BANNER SECTION */}
      <section className="relative overflow-hidden pt-4 pb-12 lg:pt-8 lg:pb-20 px-4 lg:px-8">
        <div className="max-w-7xl mx-auto text-center space-y-8 relative z-10">
          
          {/* Main Headline */}
          <h1 className="text-4xl sm:text-6xl lg:text-7xl font-extrabold text-gray-900 tracking-tight leading-none max-w-5xl mx-auto">
            Rent Anything,<br />
            <span className="bg-gradient-to-r from-gray-900 via-gray-700 to-gray-900 bg-clip-text text-transparent">
              Anywhere in Pakistan.
            </span>
          </h1>

          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-gray-900 text-white text-xs font-semibold px-4 py-2 rounded-full shadow-lg">
            <Zap className="w-4 h-4 fill-amber-400 text-amber-400" />
            <span>Pakistan's 1st AI-Powered P2P Equipment Rental Platform</span>
          </div>

          {/* Subheadline */}
          <p className="text-base sm:text-lg text-gray-600 max-w-2xl mx-auto font-normal leading-relaxed">
            Monetize your idle cameras, generators, power tools & heavy machinery — or rent verified gear in <span className="font-semibold text-gray-900">Attock, Islamabad, Rawalpindi, and Lahore</span> at a fraction of the cost.
          </p>

          {/* Call to Action Buttons */}
          <div className="flex flex-col sm:flex-row justify-center items-center gap-3 pt-2">
            <Link
              to="/signup"
              className="w-full sm:w-auto px-8 py-4 bg-gray-900 hover:bg-black text-white text-sm font-semibold rounded-2xl shadow-xl hover:shadow-2xl transition-all flex items-center justify-center gap-2"
            >
              <span>Get Started / Sign Up</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <Link
              to="/login"
              className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-gray-50 text-gray-900 text-sm font-semibold rounded-2xl border border-gray-300 shadow-sm transition-all flex items-center justify-center gap-2"
            >
              <span>Sign In to Account</span>
            </Link>
          </div>

          {/* Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-4xl mx-auto pt-10 text-xs">
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-gray-200 shadow-2xs">
              <p className="text-2xl font-bold text-gray-900">1,200+</p>
              <p className="text-gray-500">Verified Gear Items</p>
            </div>
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-gray-200 shadow-2xs">
              <p className="text-2xl font-bold text-gray-900">Rs 1.5M+</p>
              <p className="text-gray-500">Escrow Protected</p>
            </div>
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-gray-200 shadow-2xs">
              <p className="text-2xl font-bold text-gray-900">4.9 ★</p>
              <p className="text-gray-500">Community Rating</p>
            </div>
            <div className="bg-white/80 backdrop-blur-md p-4 rounded-2xl border border-gray-200 shadow-2xs">
              <p className="text-2xl font-bold text-gray-900">100%</p>
              <p className="text-gray-500">Escrow Safety</p>
            </div>
          </div>

        </div>
      </section>

      {/* 2. CATEGORY SHOWCASE */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="text-center space-y-2 mb-10">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Browse by Equipment Category</h2>
          <p className="text-xs sm:text-sm text-gray-500">Find specialized tools and machinery near your location</p>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          {categories.map((cat, idx) => (
            <div
              key={idx}
              className={`p-5 rounded-3xl bg-white border ${cat.border} hover:shadow-lg hover:-translate-y-1 transition-all duration-300 text-center space-y-3 block select-none group cursor-default`}
            >
              <div className="text-4xl group-hover:scale-110 transition-transform">{cat.icon}</div>
              <div>
                <h3 className="font-bold text-xs text-gray-900">{cat.name}</h3>
                <p className="text-[10px] text-gray-400 mt-0.5">{cat.items}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. HOW RENTEDGE WORKS */}
      <section id="how-it-works" className="bg-white border-y border-gray-200 py-16 px-4 lg:px-8">
        <div className="max-w-7xl mx-auto space-y-12">
          <div className="text-center space-y-2">
            <span className="text-xs font-bold text-indigo-600 uppercase tracking-wider">Simple & Transparent</span>
            <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">How RentEdge Works</h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-center">
            
            <div className="p-6 space-y-4 rounded-3xl bg-[#FAF9F6] border border-gray-200">
              <div className="w-12 h-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center mx-auto text-lg font-bold">
                1
              </div>
              <h3 className="font-bold text-sm text-gray-900">Discover Gear Near You</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Use our interactive Leaflet map to filter cameras, generators, and tools by price, rating, and distance in km.
              </p>
            </div>

            <div className="p-6 space-y-4 rounded-3xl bg-[#FAF9F6] border border-gray-200">
              <div className="w-12 h-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center mx-auto text-lg font-bold">
                2
              </div>
              <h3 className="font-bold text-sm text-gray-900">Book & Escrow Pay</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Select your dates. Payment is held in secure escrow — funds are only released to the owner after you inspect the gear.
              </p>
            </div>

            <div className="p-6 space-y-4 rounded-3xl bg-[#FAF9F6] border border-gray-200">
              <div className="w-12 h-12 rounded-2xl bg-gray-900 text-white flex items-center justify-center mx-auto text-lg font-bold">
                3
              </div>
              <h3 className="font-bold text-sm text-gray-900">Rent Fast & Work Smart</h3>
              <p className="text-xs text-gray-500 leading-relaxed">
                Coordinate pickup via in-app chat, complete your project, return the equipment, and exchange mutual 5-star reviews.
              </p>
            </div>

          </div>
        </div>
      </section>

      {/* 4. CORE FEATURES & TRUST BADGES */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8 space-y-12">
        <div className="text-center space-y-2">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900">Why RentEdge is Built for Pakistan</h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          
          <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-gray-900">Escrow Payment Protection</h3>
            <p className="text-gray-500 leading-relaxed">
              Your money is never sent directly to owners until you confirm equipment is received in good condition.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
              <Sparkles className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-gray-900">AI Recommendation Engine</h3>
            <p className="text-gray-500 leading-relaxed">
              Scikit-Learn hybrid filtering suggests the right equipment specs tailored to your project.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold">
              <MapPin className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-gray-900">Hyper-Local Map Discovery</h3>
            <p className="text-gray-500 leading-relaxed">
              Interactive OpenStreetMap pinpointing rental gear across Attock, Islamabad, Rawalpindi, and Lahore.
            </p>
          </div>

          <div className="bg-white p-6 rounded-3xl border border-gray-200 space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-100 text-purple-700 flex items-center justify-center font-bold">
              <MessageSquare className="w-5 h-5" />
            </div>
            <h3 className="font-bold text-sm text-gray-900">Direct Chat & Support</h3>
            <p className="text-gray-500 leading-relaxed">
              Communicate directly with equipment owners and get 24/7 AI chatbot assistance.
            </p>
          </div>

        </div>
      </section>

      {/* 5. CALL TO ACTION BANNER (Glassy Card with Single Arrow CTA) */}
      <section className="max-w-7xl mx-auto px-4 lg:px-8">
        <div className="bg-gray-900/90 backdrop-blur-xl border border-white/15 text-white rounded-3xl p-8 lg:p-14 text-center space-y-6 shadow-2xl relative overflow-hidden">
          {/* Subtle background glow */}
          <div className="absolute -top-24 -left-24 w-72 h-72 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute -bottom-24 -right-24 w-72 h-72 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />

          <div className="max-w-2xl mx-auto space-y-4 relative z-10">
            <div className="inline-flex items-center gap-2 bg-white/10 backdrop-blur-md px-3.5 py-1.5 rounded-full text-xs font-semibold border border-white/10 text-amber-300">
              <Zap className="w-3.5 h-3.5 fill-amber-300" />
              <span>Earn Passive Income</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight">
              Have Idle Gear Sitting Around?
            </h2>

            <p className="text-xs sm:text-sm text-gray-300 font-normal leading-relaxed">
              Turn your unused cameras, generators, power tools, and heavy machinery into passive income today. List your gear in less than 2 minutes.
            </p>

            <div className="pt-4 flex justify-center">
              <Link
                to="/signup"
                className="inline-flex items-center justify-center gap-2.5 px-8 py-4 bg-white hover:bg-gray-100 text-gray-900 text-xs sm:text-sm font-bold rounded-2xl transition-all shadow-xl hover:shadow-2xl hover:scale-105 group"
              >
                <span>List Your Equipment Now</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform text-gray-900" />
              </Link>
            </div>
          </div>
        </div>
      </section>

    </div>
  );
};

export default Landing;
