import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth, DEMO_CREDENTIALS } from '../../context/AuthContext';
import { BiLockAlt, BiEnvelope, BiStore, BiBuildings, BiCycling, BiShieldQuarter, BiErrorCircle } from 'react-icons/bi';

const LoginPage = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { login, quickDemoLogin, isLoading } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Where to send user after login
  const from = location.state?.from?.pathname || null;

  const redirectAfterAuth = (role) => {
    if (from) {
      navigate(from, { replace: true });
      return;
    }
    const r = (role || '').toUpperCase();
    if (r === 'ADMIN') navigate('/admin', { replace: true });
    else if (r === 'NGO') navigate('/ngo', { replace: true });
    else if (r === 'VOLUNTEER') navigate('/volunteer', { replace: true });
    else navigate('/donor', { replace: true });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setErrorMessage('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    const res = await login(trimmedEmail, password);
    setSubmitting(false);

    if (res.success) {
      redirectAfterAuth(res.user?.role);
    } else {
      setErrorMessage(res.error || 'Invalid credentials');
    }
  };

  const handleDemoLogin = async (roleKey) => {
    setErrorMessage('');
    setSubmitting(true);
    const res = await quickDemoLogin(roleKey);
    setSubmitting(false);

    if (res.success) {
      redirectAfterAuth(res.user?.role);
    } else {
      setErrorMessage(res.error || 'Demo login failed');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-emerald-50/20 to-teal-50/30 flex flex-col justify-center py-12 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
        <div className="inline-flex items-center gap-2 mb-3">
          <span className="text-4xl font-black bg-gradient-to-r from-primary-600 via-emerald-600 to-teal-600 bg-clip-text text-transparent">
            ResQ
          </span>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800">
            Platform
          </span>
        </div>
        <h2 className="text-2xl font-extrabold text-gray-900">
          Sign In to ResQ
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          AI-Powered Surplus Food Rescue Network
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md px-4 sm:px-0">
        <div className="bg-white py-8 px-6 sm:px-10 shadow-xl rounded-3xl border border-gray-100">
          {/* Quick Demo Switcher Strip */}
          <div className="mb-6 p-3.5 bg-gray-50 rounded-2xl border border-gray-200/80">
            <p className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-2.5 text-center">
              One-Click Evaluator & Demo Sign-In
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting || isLoading}
                onClick={() => handleDemoLogin('DONOR')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-primary-50 text-gray-700 hover:text-primary-700 border border-gray-200 transition-colors shadow-2xs"
              >
                <BiStore className="text-primary-600 shrink-0" size={16} />
                <span className="truncate">Donor Portal</span>
              </button>

              <button
                type="button"
                disabled={submitting || isLoading}
                onClick={() => handleDemoLogin('NGO')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-blue-50 text-gray-700 hover:text-blue-700 border border-gray-200 transition-colors shadow-2xs"
              >
                <BiBuildings className="text-blue-600 shrink-0" size={16} />
                <span className="truncate">NGO Portal</span>
              </button>

              <button
                type="button"
                disabled={submitting || isLoading}
                onClick={() => handleDemoLogin('VOLUNTEER')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-emerald-50 text-gray-700 hover:text-emerald-700 border border-gray-200 transition-colors shadow-2xs"
              >
                <BiCycling className="text-emerald-600 shrink-0" size={16} />
                <span className="truncate">Volunteer</span>
              </button>

              <button
                type="button"
                disabled={submitting || isLoading}
                onClick={() => handleDemoLogin('ADMIN')}
                className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white hover:bg-purple-50 text-gray-700 hover:text-purple-700 border border-gray-200 transition-colors shadow-2xs"
              >
                <BiShieldQuarter className="text-purple-600 shrink-0" size={16} />
                <span className="truncate">Admin HQ</span>
              </button>
            </div>
          </div>

          {/* Form Error Banner */}
          {errorMessage && (
            <div className="mb-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-800 text-sm flex items-center gap-2.5 animate-in fade-in">
              <BiErrorCircle size={20} className="shrink-0 text-red-600" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Regular Login Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label htmlFor="email" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                Email Address
              </label>
              <div className="mt-1 relative rounded-xl shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <BiEnvelope size={18} />
                </div>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. donor@resq.org"
                  className="block w-full pl-10 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-xs font-bold uppercase tracking-wider text-gray-700">
                Password
              </label>
              <div className="mt-1 relative rounded-xl shadow-2xs">
                <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-gray-400">
                  <BiLockAlt size={18} />
                </div>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="block w-full pl-10 pr-3.5 py-2.5 border border-gray-300 rounded-xl text-sm placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
                />
              </div>
            </div>

            <div>
              <button
                type="submit"
                disabled={submitting || isLoading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-xl shadow-sm text-sm font-bold text-white bg-primary-600 hover:bg-primary-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Authenticating...' : 'Sign In with Email'}
              </button>
            </div>
          </form>

          {/* Registration link */}
          <div className="mt-6 text-center text-xs text-gray-500">
            New to the ResQ platform?{' '}
            <Link to="/register" className="font-bold text-primary-600 hover:text-primary-700">
              Create an account
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
