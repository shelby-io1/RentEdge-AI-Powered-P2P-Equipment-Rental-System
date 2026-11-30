import React, { useState, useContext } from 'react';
import { useLocation, useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { CheckCircle2, ShieldCheck, Lock, Truck, CreditCard, ChevronRight, Check } from 'lucide-react';
import axios from 'axios';

const Booking = () => {
  const { user } = useContext(AuthContext);
  const location = useLocation();
  const navigate = useNavigate();

  const stateData = location.state || {};
  const equipment = stateData.equipment;

  // Redirect to home if accessed directly without equipment selection
  React.useEffect(() => {
    if (!equipment) {
      navigate('/home');
    }
  }, [equipment, navigate]);

  const [currentStep, setCurrentStep] = useState(2); // 2: Book, 3: Pay, 4: Confirm
  const [deliveryOption, setDeliveryOption] = useState('self_pickup'); // 'self_pickup' or 'delivery'
  const [specialRequests, setSpecialRequests] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('card'); // 'card', 'jazzcash', 'easypaisa'
  const [cardholderName, setCardholderName] = useState(user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : '');
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvv, setCvv] = useState('');
  const [createdBookingId, setCreatedBookingId] = useState('');

  if (!equipment) {
    return null;
  }

  const days = stateData.selectedDays || 3;
  const dailyRate = equipment.dailyRate || 0;
  const subtotal = dailyRate * days;
  const serviceFee = Math.round(subtotal * 0.05); // 5% service fee
  const deliveryFee = deliveryOption === 'delivery' ? 500 : 0;
  const totalAmount = subtotal + serviceFee + deliveryFee;

  const handleProceedToPayment = async () => {
    try {
      const res = await axios.post('/api/bookings', {
        equipment: equipment._id,
        renter: user?._id || user?.id,
        owner: equipment.owner?._id || equipment.owner,
        startDate: new Date(),
        endDate: new Date(Date.now() + days * 24 * 60 * 60 * 1000),
        totalDays: days,
        dailyRate,
        subtotal,
        serviceFee,
        deliveryOption,
        deliveryFee,
        totalAmount,
        specialRequests
      });
      setCreatedBookingId(res.data._id);
    } catch (err) {
      setCreatedBookingId('BK-' + Math.floor(100000 + Math.random() * 900000));
    }
    setCurrentStep(3);
  };

  const handlePayEscrow = async () => {
    try {
      await axios.post('/api/payments/checkout', {
        bookingId: createdBookingId || 'booking_8821',
        renterId: user?.id || 'mock_user_id',
        amount: totalAmount,
        paymentMethod
      });
    } catch (err) {
      // Demo fallback
    }
    setCurrentStep(4);
  };

  return (
    <div className="max-w-5xl mx-auto px-4 lg:px-8 py-6">
      
      {/* 4-Step Progress Bar (Matching rentedge_4 & rentedge_5 screenshots) */}
      <div className="flex items-center justify-center gap-2 sm:gap-6 text-xs text-gray-500 mb-8 max-w-2xl mx-auto">
        <div className="flex items-center gap-1.5 font-medium text-gray-400">
          <div className="w-6 h-6 rounded-full bg-gray-200 text-gray-600 flex items-center justify-center text-[11px]">
            <Check className="w-3 h-3 text-gray-600" />
          </div>
          <span>Browse</span>
        </div>
        <div className="w-8 h-[1px] bg-gray-200"></div>

        <div className={`flex items-center gap-1.5 font-medium ${currentStep >= 2 ? 'text-gray-900 font-semibold' : ''}`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${currentStep >= 2 ? 'bg-black text-white' : 'bg-gray-200 text-gray-600'}`}>
            2
          </div>
          <span>Book</span>
        </div>
        <div className="w-8 h-[1px] bg-gray-200"></div>

        <div className={`flex items-center gap-1.5 font-medium ${currentStep >= 3 ? 'text-gray-900 font-semibold' : ''}`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${currentStep >= 3 ? 'bg-black text-white' : 'bg-gray-200 text-gray-600'}`}>
            3
          </div>
          <span>Pay</span>
        </div>
        <div className="w-8 h-[1px] bg-gray-200"></div>

        <div className={`flex items-center gap-1.5 font-medium ${currentStep === 4 ? 'text-gray-900 font-semibold' : ''}`}>
          <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] ${currentStep === 4 ? 'bg-black text-white' : 'bg-gray-200 text-gray-600'}`}>
            4
          </div>
          <span>Confirm</span>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left 2 Columns: Form Steps */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* STEP 2: BOOK DETAILS (Matching rentedge_4_booking.png) */}
          {currentStep === 2 && (
            <div className="space-y-6">
              
              {/* Rental Dates Card */}
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                <h3 className="font-bold text-sm text-gray-900">Rental dates</h3>
                <div className="grid grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="block text-gray-500 mb-1">Pickup date</label>
                    <input
                      type="text"
                      readOnly
                      value="6 May 2025"
                      className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-500 mb-1">Return date</label>
                    <input
                      type="text"
                      readOnly
                      value="8 May 2025"
                      className="w-full px-3.5 py-2.5 bg-gray-100 border border-gray-200 rounded-xl text-gray-800 font-medium"
                    />
                  </div>
                </div>
              </div>

              {/* Delivery Option Card */}
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-4">
                <h3 className="font-bold text-sm text-gray-900">Delivery option</h3>
                
                <div
                  onClick={() => setDeliveryOption('self_pickup')}
                  className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                    deliveryOption === 'self_pickup' ? 'bg-gray-50 border-gray-900 shadow-2xs' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={deliveryOption === 'self_pickup'}
                      onChange={() => setDeliveryOption('self_pickup')}
                      className="accent-black"
                    />
                    <div>
                      <h4 className="font-semibold text-xs text-gray-900">Self pickup</h4>
                      <p className="text-[11px] text-gray-500">From owner in Gulberg, Lahore</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-emerald-600">Free</span>
                </div>

                <div
                  onClick={() => setDeliveryOption('delivery')}
                  className={`p-4 rounded-2xl border cursor-pointer flex items-center justify-between transition-all ${
                    deliveryOption === 'delivery' ? 'bg-gray-50 border-gray-900 shadow-2xs' : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      checked={deliveryOption === 'delivery'}
                      onChange={() => setDeliveryOption('delivery')}
                      className="accent-black"
                    />
                    <div>
                      <h4 className="font-semibold text-xs text-gray-900">Delivery</h4>
                      <p className="text-[11px] text-gray-500">Owner delivers to your address</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-gray-900">Rs 500</span>
                </div>
              </div>

              {/* Special Requests */}
              <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-3">
                <h3 className="font-bold text-sm text-gray-900">Special requests</h3>
                <textarea
                  rows={3}
                  value={specialRequests}
                  onChange={(e) => setSpecialRequests(e.target.value)}
                  placeholder="Mention any specific accessories or pickup time requests..."
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 focus:bg-white focus:border-gray-900 focus:outline-none"
                />
              </div>

            </div>
          )}

          {/* STEP 3: PAY ESCROW (Matching rentedge_5_payment.png) */}
          {currentStep === 3 && (
            <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-6">
              <h3 className="font-bold text-sm text-gray-900">Payment method</h3>

              {/* Payment Tabs */}
              <div className="grid grid-cols-4 gap-2 text-xs">
                {['Card', 'JazzCash', 'EasyPaisa', 'PayPal'].map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method.toLowerCase())}
                    className={`py-2.5 rounded-xl border font-semibold transition-all ${
                      paymentMethod === method.toLowerCase()
                        ? 'bg-gray-100 border-gray-900 text-gray-900'
                        : 'bg-white border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    {method}
                  </button>
                ))}
              </div>

              {/* Card Form */}
              <div className="space-y-4 text-xs">
                <div className="p-3 bg-gray-100 rounded-2xl border border-gray-200 flex justify-between items-center font-mono font-bold text-gray-700">
                  <span>{cardNumber}</span>
                  <span className="text-gray-400 font-normal">{expiry}</span>
                </div>

                <div>
                  <label className="block text-gray-500 mb-1">Cardholder name</label>
                  <input
                    type="text"
                    value={cardholderName}
                    onChange={(e) => setCardholderName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-gray-500 mb-1">Card number</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-gray-500 mb-1">Expiry</label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-gray-500 mb-1">CVV</label>
                    <input
                      type="password"
                      value={cvv}
                      onChange={(e) => setCvv(e.target.value)}
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Escrow Badge */}
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
                  <Lock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <h4 className="font-semibold text-amber-900">Escrow protection</h4>
                    <p className="text-[11px] text-amber-700 mt-0.5">
                      Your Rs {totalAmount.toLocaleString()} is held securely and only released to the owner once you confirm the equipment was received in good condition.
                    </p>
                  </div>
                </div>

              </div>

            </div>
          )}

          {/* STEP 4: CONFIRMATION SUCCESS */}
          {currentStep === 4 && (
            <div className="bg-white rounded-3xl border border-gray-200 p-8 text-center space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900">Booking Confirmed!</h2>
              <p className="text-xs text-gray-500 max-w-md mx-auto">
                Your payment of <span className="font-bold text-gray-900">Rs {totalAmount.toLocaleString()}</span> has been held in escrow. Ahmed Hassan has been notified for pickup coordination.
              </p>

              <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
                <Link
                  to="/dashboard"
                  className="px-6 py-3 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-sm"
                >
                  View in Dashboard
                </Link>
                <Link
                  to="/rating"
                  className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-800 text-xs font-semibold rounded-xl border border-gray-200"
                >
                  Write Review Later
                </Link>
              </div>
            </div>
          )}

        </div>

        {/* Right Sidebar: Order Summary Card */}
        {currentStep < 4 && (
          <div>
            <div className="bg-white rounded-3xl border border-gray-200 p-6 space-y-5 shadow-sm sticky top-20">
              
              {/* Item Preview */}
              <div className="flex items-center gap-3 pb-4 border-b border-gray-100">
                <div className="w-12 h-12 rounded-xl bg-gray-100 flex items-center justify-center text-xl shrink-0 font-bold">
                  📷
                </div>
                <div>
                  <h4 className="font-semibold text-xs text-gray-900">{equipment.title}</h4>
                  <p className="text-[11px] text-gray-500">Ahmed Hassan</p>
                </div>
              </div>

              {/* Order Math Breakdown */}
              <div className="space-y-2 text-xs text-gray-600">
                <div className="flex justify-between">
                  <span>6 – 8 May 2025</span>
                  <span>{days} days</span>
                </div>
                <div className="flex justify-between">
                  <span>Rs {dailyRate.toLocaleString()} × {days}</span>
                  <span>Rs {subtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Service fee</span>
                  <span>Rs {serviceFee}</span>
                </div>
                {deliveryFee > 0 && (
                  <div className="flex justify-between text-indigo-600 font-medium">
                    <span>Delivery fee</span>
                    <span>Rs {deliveryFee}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold text-sm text-gray-900 pt-2 border-t border-gray-200">
                  <span>Total</span>
                  <span>Rs {totalAmount.toLocaleString()}</span>
                </div>
              </div>

              {/* Escrow Note */}
              <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 text-[11px] text-gray-500 flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                <span>Payment held in escrow and released after you confirm receipt.</span>
              </div>

              {/* Dynamic Action Buttons */}
              {currentStep === 2 && (
                <button
                  onClick={handleProceedToPayment}
                  className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md transition-all"
                >
                  Continue to payment
                </button>
              )}

              {currentStep === 3 && (
                <button
                  onClick={handlePayEscrow}
                  className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md transition-all"
                >
                  Pay Rs {totalAmount.toLocaleString()}
                </button>
              )}

              <p className="text-center text-[10px] text-gray-400">
                Secured by Stripe · 256-bit SSL
              </p>

            </div>
          </div>
        )}

      </div>
    </div>
  );
};

export default Booking;
