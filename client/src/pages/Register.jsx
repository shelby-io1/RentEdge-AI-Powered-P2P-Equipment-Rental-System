import React, { useState, useContext, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Zap, CheckCircle2, ArrowLeft, ShieldAlert, Check, X, ArrowRight, Eye, EyeOff } from 'lucide-react';
import axios from 'axios';

const USERNAME_REGEX = /^[a-z0-9._]{3,20}$/;

const Register = () => {
  const { login } = useContext(AuthContext);
  const navigate = useNavigate();

  const [role, setRole] = useState('both');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [username, setUsername] = useState('');
  const [usernameStatus, setUsernameStatus] = useState({
    checking: false,
    valid: false,
    available: false,
    message: ''
  });
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [showSuccessModal, setShowSuccessModal] = useState(false);

  const cleanUsername = username.trim().toLowerCase().replace(/^@+/, '');

  // Live username availability check
  useEffect(() => {
    if (!cleanUsername) {
      setUsernameStatus({ checking: false, valid: false, available: false, message: '' });
      return;
    }

    if (!USERNAME_REGEX.test(cleanUsername)) {
      setUsernameStatus({
        checking: false,
        valid: false,
        available: false,
        message: '3–20 chars: lowercase letters, numbers, dots, or underscores'
      });
      return;
    }

    let cancelled = false;
    setUsernameStatus({ checking: true, valid: true, available: false, message: 'Checking...' });
    const timer = setTimeout(async () => {
      try {
        const res = await axios.get('/api/auth/check-username', {
          params: { username: cleanUsername }
        });
        if (!cancelled) {
          setUsernameStatus({
            checking: false,
            valid: !!res.data?.valid,
            available: !!res.data?.available,
            message: res.data?.message || ''
          });
        }
      } catch (err) {
        if (!cancelled) {
          setUsernameStatus({
            checking: false,
            valid: true,
            available: false,
            message: 'Could not verify username right now.'
          });
        }
      }
    }, 300);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [cleanUsername]);

  // Password constraints validation logic
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password);
  const isPasswordValid = hasMinLength && hasUppercase && hasNumber && hasSpecialChar;
  const isConfirmMatching = password === confirmPassword && confirmPassword.length > 0;

  const isEmailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    // 1. Username Check
    if (!cleanUsername || !USERNAME_REGEX.test(cleanUsername)) {
      setError('Please choose a valid username (3–20 chars: lowercase letters, numbers, dots, or underscores).');
      return;
    }
    if (usernameStatus.checking) {
      setError('Please wait while we check username availability.');
      return;
    }
    if (!usernameStatus.available) {
      setError(usernameStatus.message || `@${cleanUsername} is not available.`);
      return;
    }

    // 2. Email Format Check
    if (!isEmailValid) {
      setError('Please enter a valid email address (e.g. name@domain.com).');
      return;
    }

    // 3. Password Strength Check
    if (!isPasswordValid) {
      setError('Password does not meet all safety requirements (8+ chars, uppercase, number, special symbol).');
      return;
    }

    // 4. Confirm Password Match Check
    if (!isConfirmMatching) {
      setError('Passwords do not match. Please verify your password entry.');
      return;
    }

    try {
      await axios.post('/api/auth/register', {
        firstName,
        lastName,
        username: cleanUsername,
        email: email.trim().toLowerCase(),
        password,
        phone,
        role
      });
      setShowSuccessModal(true);
    } catch (err) {
      setError(err.response?.data?.message || 'Registration failed. Please check your details and try again.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 pt-20 pb-8 sm:py-12 bg-[#F5F5F3] relative">
      {/* Top Left Back Arrow Button */}
      <Link
        to="/"
        className="absolute top-5 left-4 sm:top-8 sm:left-8 flex items-center gap-2 px-3.5 py-2 rounded-full bg-white/80 backdrop-blur-md hover:bg-white text-gray-700 hover:text-gray-900 border border-gray-200/80 shadow-2xs transition-all text-xs font-semibold group z-10"
      >
        <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
        <span>Back to Home</span>
      </Link>

      <div className="w-full max-w-4xl bg-white rounded-3xl shadow-xl border border-gray-200 overflow-hidden grid grid-cols-1 md:grid-cols-2 sm:my-6">
        
        {/* Left Side Banner */}
        <div className="bg-[#EFEFEF] p-8 lg:p-12 flex flex-col justify-between border-b md:border-b-0 md:border-r border-gray-200">
          <div>
            <div className="inline-flex items-center gap-2 bg-black text-white px-3.5 py-2 rounded-xl text-sm font-semibold mb-8 shadow-sm">
              <Zap className="w-4 h-4 fill-white" />
              <span>RentEdge</span>
            </div>

            <h1 className="text-3xl font-bold text-gray-900 leading-tight mb-2">
              Rent Fast,<br />
              <span className="text-gray-400">Work Smart.</span>
            </h1>
          </div>

          <div className="space-y-3 text-xs text-gray-600 font-medium my-8">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-900"></span>
              <span>List your idle equipment</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-900"></span>
              <span>AI-powered recommendations</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-gray-900"></span>
              <span>Escrow protected payments</span>
            </div>
          </div>

          <div className="text-[11px] text-gray-400">
            © 2026 RentEdge. All rights reserved. Built by Shahid &amp; Haris.
          </div>
        </div>

        {/* Right Side Form */}
        <div className="p-8 lg:p-10 flex flex-col justify-center space-y-5">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Create an account</h2>
            <p className="text-xs text-gray-500 mt-1">Join Pakistan's premier equipment rental community</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-xs p-3.5 rounded-2xl border border-red-200 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* First & Last Name */}
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-gray-600 mb-1 font-medium">First name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter first name"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-gray-600 mb-1 font-medium">Last name</label>
                <input
                  type="text"
                  required
                  placeholder="Enter last name"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
                />
              </div>
            </div>

            {/* Required @username with live availability check */}
            <div className="text-xs">
              <div className="flex justify-between items-center mb-1 gap-2">
                <label className="block text-gray-600 font-medium">Username</label>
                {cleanUsername && (
                  <span
                    className={`text-[10px] font-semibold truncate ${
                      usernameStatus.checking
                        ? 'text-gray-400'
                        : usernameStatus.available
                          ? 'text-emerald-600'
                          : 'text-red-500'
                    }`}
                  >
                    {usernameStatus.checking
                      ? 'Checking...'
                      : usernameStatus.available
                        ? `✓ ${usernameStatus.message || `@${cleanUsername} is available`}`
                        : `✗ ${usernameStatus.message}`}
                  </span>
                )}
              </div>
              <div className="relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 font-semibold">@</span>
                <input
                  type="text"
                  required
                  placeholder="e.g. ali.raza"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/^@+/, '').replace(/\s+/g, ''))}
                  className={`w-full pl-8 pr-3.5 py-2.5 bg-gray-50 border ${
                    cleanUsername
                      ? usernameStatus.checking
                        ? 'border-gray-300'
                        : usernameStatus.available
                          ? 'border-emerald-300'
                          : 'border-red-300'
                      : 'border-gray-200'
                  } rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none`}
                />
              </div>
            </div>

            {/* Email with validation */}
            <div className="text-xs">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-gray-600 font-medium">Email address</label>
                {email && (
                  <span className={`text-[10px] font-semibold ${isEmailValid ? 'text-emerald-600' : 'text-red-500'}`}>
                    {isEmailValid ? '✓ Valid Email' : '✗ Invalid Format'}
                  </span>
                )}
              </div>
              <input
                type="email"
                required
                placeholder="name@domain.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full px-3.5 py-2.5 bg-gray-50 border ${
                  email ? (isEmailValid ? 'border-emerald-300' : 'border-red-300') : 'border-gray-200'
                } rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none`}
              />
            </div>

            {/* Phone */}
            <div className="text-xs">
              <label className="block text-gray-600 mb-1 font-medium">Phone Number (+92)</label>
              <input
                type="text"
                required
                placeholder="+92 300 1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none"
              />
            </div>

            {/* Password */}
            <div className="text-xs space-y-2">
              <label className="block text-gray-600 font-medium">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`w-full px-3.5 py-2.5 pr-10 bg-gray-50 border ${
                    password ? (isPasswordValid ? 'border-emerald-300' : 'border-amber-300') : 'border-gray-200'
                  } rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>

              {/* Password Requirements Checklist */}
              {password && (
                <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl space-y-1 text-[10px] text-gray-600">
                  <p className="font-semibold text-gray-800 mb-1">Password Requirements:</p>
                  <div className="grid grid-cols-2 gap-1">
                    <div className={`flex items-center gap-1 ${hasMinLength ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
                      {hasMinLength ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-300" />}
                      <span>8+ Characters</span>
                    </div>
                    <div className={`flex items-center gap-1 ${hasUppercase ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
                      {hasUppercase ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-300" />}
                      <span>1 Uppercase (A-Z)</span>
                    </div>
                    <div className={`flex items-center gap-1 ${hasNumber ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
                      {hasNumber ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-300" />}
                      <span>1 Number (0-9)</span>
                    </div>
                    <div className={`flex items-center gap-1 ${hasSpecialChar ? 'text-emerald-600 font-semibold' : 'text-gray-400'}`}>
                      {hasSpecialChar ? <Check className="w-3 h-3 text-emerald-600" /> : <X className="w-3 h-3 text-gray-300" />}
                      <span>1 Special Symbol (!@#)</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Confirm Password */}
            <div className="text-xs">
              <div className="flex justify-between items-center mb-1">
                <label className="block text-gray-600 font-medium">Confirm Password</label>
                {confirmPassword && (
                  <span className={`text-[10px] font-semibold ${isConfirmMatching ? 'text-emerald-600' : 'text-red-500'}`}>
                    {isConfirmMatching ? '✓ Matches Password' : '✗ Does Not Match'}
                  </span>
                )}
              </div>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full px-3.5 py-2.5 pr-10 bg-gray-50 border ${
                    confirmPassword ? (isConfirmMatching ? 'border-emerald-300' : 'border-red-300') : 'border-gray-200'
                  } rounded-xl focus:bg-white focus:border-gray-900 focus:outline-none`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 px-3 flex items-center text-gray-400 hover:text-gray-700 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-md hover:shadow-lg transition-all mt-2"
            >
              Create Account
            </button>

            <p className="text-center text-xs text-gray-500 mt-4">
              Already have an account?{' '}
              <Link to="/login" className="text-gray-900 font-semibold underline">
                Sign in
              </Link>
            </p>
          </form>
        </div>

      </div>

      {/* SUCCESS MODAL POPUP */}
      {showSuccessModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl p-8 max-w-md w-full shadow-2xl text-center space-y-5 border border-gray-100 animate-in fade-in zoom-in-95 duration-200">
            
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
              <CheckCircle2 className="w-8 h-8 text-emerald-600" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold text-gray-900">Registration Successful! 🎉</h3>
              <p className="text-xs text-gray-600 leading-relaxed px-2">
                Your RentEdge account has been created. You can now sign in with your credentials to access the equipment rental marketplace.
              </p>
            </div>

            <div className="pt-2">
              <button
                onClick={() => navigate('/login')}
                className="w-full py-3.5 bg-gray-900 hover:bg-black text-white text-xs font-semibold rounded-xl shadow-lg transition-all flex items-center justify-center gap-2"
              >
                <span>Proceed to Sign In</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};

export default Register;
