import React, { useState, useContext } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Check, Star, ArrowLeft, AlertCircle } from 'lucide-react';
import axios from 'axios';

const getPersonName = (p) =>
  [p?.firstName, p?.middleName, p?.lastName].filter(Boolean).join(' ') || 'User';

const getInitials = (p) =>
  `${p?.firstName?.[0] || 'U'}${p?.lastName?.[0] || ''}`.toUpperCase();

const Rating = () => {
  const { user } = useContext(AuthContext);
  const navigate = useNavigate();
  const location = useLocation();

  const currentUserId = String(user?._id || user?.id || '');
  const booking = location.state?.booking || null;
  const equipment = location.state?.equipment || booking?.equipment || null;

  const ownerObj = typeof booking?.owner === 'object' ? booking.owner : null;
  const renterObj = typeof booking?.renter === 'object' ? booking.renter : null;
  const ownerId = String(ownerObj?._id || booking?.owner || '');
  const renterId = String(renterObj?._id || booking?.renter || '');

  const isOwnerReviewingRenter = Boolean(ownerId && ownerId === currentUserId);
  const targetPerson = isOwnerReviewingRenter ? renterObj : ownerObj;
  const targetId = isOwnerReviewingRenter ? renterId : ownerId;
  const targetRoleLabel = isOwnerReviewingRenter ? 'Renter' : 'Equipment owner';

  const [overallRating, setOverallRating] = useState(5);
  const [criteriaRatings, setCriteriaRatings] = useState({
    equipmentCondition: 5,
    communication: 5,
    listingAccuracy: 5,
    pickupExperience: 5
  });
  const [comment, setComment] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (!booking || !booking._id || !targetId) {
    return (
      <div className="max-w-xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm space-y-3">
          <h2 className="text-lg font-bold text-gray-900">No Order Selected</h2>
          <p className="text-xs text-gray-500">
            Select an order from your Profile → Reviews or My Rentals to write a review.
          </p>
          <Link
            to="/dashboard?tab=reviews"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Go to Reviews
          </Link>
        </div>
      </div>
    );
  }

  const criteriaFields = isOwnerReviewingRenter
    ? [
        { key: 'equipmentCondition', label: 'Equipment care' },
        { key: 'communication', label: 'Communication' },
        { key: 'listingAccuracy', label: 'Return punctuality' },
        { key: 'pickupExperience', label: 'Handover experience' }
      ]
    : [
        { key: 'equipmentCondition', label: 'Equipment condition' },
        { key: 'communication', label: 'Communication' },
        { key: 'listingAccuracy', label: 'Listing accuracy' },
        { key: 'pickupExperience', label: 'Pickup experience' }
      ];

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!comment.trim()) {
      setError('Please write a review comment before submitting.');
      return;
    }

    setSubmitting(true);
    try {
      await axios.post('/api/reviews', {
        booking: booking._id,
        reviewer: currentUserId,
        reviewee: targetId,
        equipment: equipment?._id || equipment,
        overallRating,
        criteriaRatings,
        comment: comment.trim()
      });

      setSubmitted(true);
      setTimeout(() => {
        navigate('/dashboard?tab=reviews');
      }, 1200);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not submit review. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const targetName = getPersonName(targetPerson);

  return (
    <div className="max-w-xl mx-auto px-4 py-8 space-y-4">
      <button
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div className="bg-white rounded-3xl border border-gray-200 p-8 shadow-sm space-y-6">
        
        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-gray-100 border border-gray-200 text-gray-900 flex items-center justify-center mx-auto">
            <Check className="w-6 h-6 stroke-[3]" />
          </div>
          <h2 className="text-xl font-bold text-gray-900">
            {isOwnerReviewingRenter ? 'Rate Your Renter' : 'Rate Your Rental'}
          </h2>
          <p className="text-xs text-gray-500">
            <span className="font-semibold text-gray-800">{equipment?.title || 'Equipment Rental'}</span>
            {booking.startDate && (
              <>
                {' · '}
                {new Date(booking.startDate).toLocaleDateString()} – {new Date(booking.endDate).toLocaleDateString()}
              </>
            )}
            {!isOwnerReviewingRenter && (
              <>
                {' · '}
                <span className="font-semibold text-emerald-600">Escrow released on review</span>
              </>
            )}
          </p>
        </div>

        <div className="border-t border-gray-100 pt-4">
          <h3 className="font-semibold text-xs text-gray-700 mb-2">
            Rate your experience with {targetName}
          </h3>

          {/* Target User Identity Pill */}
          <Link
            to={`/user/${targetId}`}
            className="bg-gray-100/70 hover:bg-gray-100 border border-gray-200 rounded-2xl p-3 flex items-center gap-3 mb-4 transition-colors group"
          >
            <div className="w-10 h-10 rounded-full bg-gray-900 text-white flex items-center justify-center font-bold text-xs overflow-hidden shrink-0">
              {targetPerson?.avatar ? (
                <img src={targetPerson.avatar} alt={targetName} className="w-full h-full object-cover" />
              ) : (
                <span>{getInitials(targetPerson)}</span>
              )}
            </div>
            <div>
              <div className="flex items-center gap-1.5 flex-wrap">
                <h4 className="font-semibold text-xs text-gray-900 group-hover:underline">{targetName}</h4>
                {targetPerson?.username && (
                  <span className="text-[11px] text-indigo-600 font-semibold">@{targetPerson.username}</span>
                )}
              </div>
              <p className="text-[11px] text-gray-500">{targetRoleLabel}</p>
            </div>
          </Link>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            
            {/* Overall Rating Stars */}
            <div>
              <label className="block text-[11px] text-gray-500 font-medium mb-1.5">Overall rating</label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setOverallRating(star)}
                    className="p-1 text-amber-400 hover:scale-110 transition-transform"
                  >
                    <Star
                      className={`w-6 h-6 ${star <= overallRating ? 'fill-amber-400 text-amber-400' : 'text-gray-300'}`}
                    />
                  </button>
                ))}
                <span className="ml-2 text-xs font-bold text-gray-900">{overallRating} / 5</span>
              </div>
            </div>

            {/* Interactive Criteria Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              {criteriaFields.map(({ key, label }) => (
                <div
                  key={key}
                  className="bg-gray-50 p-2.5 rounded-xl border border-gray-200/80 flex justify-between items-center gap-2"
                >
                  <span className="text-gray-600 font-medium text-[11px]">{label}</span>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setCriteriaRatings((prev) => ({ ...prev, [key]: s }))}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            s <= criteriaRatings[key] ? 'fill-amber-400 text-amber-400' : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {/* Review Comment Textarea */}
            <div>
              <label className="block text-[11px] text-gray-500 font-medium mb-1.5">Write a review</label>
              <textarea
                rows={3}
                required
                placeholder={`Share your experience with ${targetName}...`}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white focus:border-gray-900 focus:outline-none"
              />
            </div>

            {/* Submit CTA */}
            <button
              type="submit"
              disabled={submitted || submitting}
              className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md transition-all disabled:bg-emerald-600 disabled:opacity-80"
            >
              {submitted ? 'Review Submitted ✓' : submitting ? 'Submitting...' : 'Submit Permanent Review'}
            </button>

            <p className="text-center text-[10px] text-gray-400">
              Reviews are permanent once submitted and visible on {targetName}&apos;s public profile.
            </p>

          </form>

        </div>

      </div>
    </div>
  );
};

export default Rating;
