import React, { useState, useEffect, useRef } from 'react';
import { useMutation } from '@tanstack/react-query';
import { useNavigate, Link } from 'react-router-dom';
import { gsap } from 'gsap';
import { signup as signupApi } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

export default function SignupPage() {
  const navigate = useNavigate();
  const { login } = useAuth();
  const { theme } = useTheme();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const containerRef = useRef(null);
  const formRef = useRef(null);

  // LOGIC UNTOUCHED: Animation triggers
  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, scale: 0.95 },
        { opacity: 1, scale: 1, duration: 0.5, ease: 'power2.out' },
      );
    }
    if (formRef.current) {
      gsap.fromTo(
        formRef.current,
        { y: 20, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.6, delay: 0.2, ease: 'power2.out' },
      );
    }
  }, []);

  const mutation = useMutation({
    mutationFn: (payload) => signupApi(payload),
    onSuccess: (data) => {
      login(data);
      navigate('/employees', { replace: true });
    },
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    mutation.mutate(form);
  };

  const isDark = theme === 'dark';

  return (
    <div
      ref={containerRef}
      className={`min-h-screen flex items-center justify-center px-4 sm:px-6 lg:px-8 relative overflow-hidden transition-colors duration-500 ${
        isDark
          ? 'bg-slate-950 text-slate-200'
          : 'bg-slate-50 text-slate-800'
      }`}
    >
      {/* 1. Background Ambient Effects (UI Only) */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        {/* Grid Pattern */}
        <div 
            className={`absolute inset-0 opacity-[0.03] ${
                isDark 
                ? 'bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]' 
                : 'bg-[linear-gradient(to_right,#00000012_1px,transparent_1px),linear-gradient(to_bottom,#00000012_1px,transparent_1px)] bg-[size:24px_24px]'
            }`} 
        />

        {/* Gradient Blobs */}
        <div
          className={`absolute -top-[10%] -right-[5%] w-[500px] h-[500px] rounded-full blur-[100px] opacity-30 mix-blend-screen animate-pulse ${
            isDark ? 'bg-emerald-600/40' : 'bg-emerald-400/40'
          }`}
        />
        <div
          className={`absolute -bottom-[10%] -left-[5%] w-[500px] h-[500px] rounded-full blur-[100px] opacity-30 mix-blend-screen animate-pulse delay-700 ${
            isDark ? 'bg-blue-600/30' : 'bg-blue-400/30'
          }`}
        />
      </div>

      {/* 2. Main Card */}
      <div ref={formRef} className="relative w-full max-w-md z-10">
        <div
          className={`rounded-3xl border backdrop-blur-2xl shadow-2xl p-8 sm:p-10 transition-all duration-300 ${
            isDark
              ? 'bg-slate-900/60 border-slate-800/60 shadow-black/40'
              : 'bg-white/70 border-white/60 shadow-xl shadow-emerald-900/5'
          }`}
        >
          {/* Header Section */}
          <div className="text-center mb-10">
            <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-400 mb-6 shadow-lg shadow-emerald-500/25 ring-4 ring-offset-0 ring-white/10">
              <span className="text-2xl font-bold text-white tracking-tight">EA</span>
            </div>
            <h1
              className={`text-3xl font-bold tracking-tight mb-2 ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Get started
            </h1>
            <p
              className={`text-sm font-medium ${
                isDark ? 'text-slate-400' : 'text-slate-500'
              }`}
            >
              Create a new account to manage employees
            </p>
          </div>

          {/* Form Section */}
          <form onSubmit={handleSubmit} className="space-y-6">
            
            {/* Full Name Field */}
            <div className="space-y-2">
              <label
                className={`text-xs font-semibold uppercase tracking-wider ml-1 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Full Name
              </label>
              <div className="relative group">
                <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                    isDark ? 'text-slate-500 group-focus-within:text-emerald-400' : 'text-slate-400 group-focus-within:text-emerald-500'
                }`}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                </div>
                <input
                  type="text"
                  name="name"
                  value={form.name}
                  onChange={handleChange}
                  required
                  className={`w-full pl-10 pr-4 py-3.5 rounded-xl border outline-none transition-all duration-200 ${
                    isDark
                      ? 'bg-slate-950/50 border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500/50 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10'
                  }`}
                  placeholder="John Doe"
                />
              </div>
            </div>

            {/* Email Field */}
            <div className="space-y-2">
              <label
                className={`text-xs font-semibold uppercase tracking-wider ml-1 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Email Address
              </label>
              <div className="relative group">
                <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                    isDark ? 'text-slate-500 group-focus-within:text-emerald-400' : 'text-slate-400 group-focus-within:text-emerald-500'
                }`}>
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/></svg>
                </div>
                <input
                  type="email"
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  required
                  className={`w-full pl-10 pr-4 py-3.5 rounded-xl border outline-none transition-all duration-200 ${
                    isDark
                      ? 'bg-slate-950/50 border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500/50 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10'
                  }`}
                  placeholder="name@company.com"
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <label
                className={`text-xs font-semibold uppercase tracking-wider ml-1 ${
                  isDark ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Password
              </label>
              <div className="relative group">
                <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${
                    isDark ? 'text-slate-500 group-focus-within:text-emerald-400' : 'text-slate-400 group-focus-within:text-emerald-500'
                }`}>
                   <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5"><rect width="18" height="11" x="3" y="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={form.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                  className={`w-full pl-10 pr-12 py-3.5 rounded-xl border outline-none transition-all duration-200 ${
                    isDark
                      ? 'bg-slate-950/50 border-slate-800 text-slate-100 placeholder-slate-600 focus:border-emerald-500/50 focus:bg-slate-900 focus:ring-4 focus:ring-emerald-500/10'
                      : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10'
                  }`}
                  placeholder="At least 6 characters"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className={`absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-slate-500/10 transition-colors ${
                    isDark ? 'text-slate-400 hover:text-slate-300' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {showPassword ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                    </svg>
                  ) : (
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                  )}
                </button>
              </div>
            </div>

            {/* Error Message */}
            {mutation.isError && (
              <div
                className={`p-4 rounded-xl border flex items-center gap-3 animate-in fade-in slide-in-from-top-1 ${
                  isDark
                    ? 'bg-red-500/10 border-red-500/20 text-red-200'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 shrink-0"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>
                <span className="text-sm font-medium">
                  {mutation.error?.response?.data?.message || 'Signup failed. Please try again.'}
                </span>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={mutation.isPending}
              className={`w-full relative group overflow-hidden py-3.5 px-4 rounded-xl font-semibold shadow-lg transition-all duration-200 transform active:scale-[0.98] disabled:opacity-70 disabled:cursor-not-allowed ${
                  isDark 
                  ? 'text-white shadow-emerald-500/20 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400' 
                  : 'text-white shadow-emerald-500/30 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400'
              }`}
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:animate-[shimmer_1.5s_infinite]"></div>
              
              {mutation.isPending ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                  </svg>
                  <span className="animate-pulse">Creating Account...</span>
                </span>
              ) : (
                <span className="flex items-center justify-center gap-2">
                  Create Account
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-4 h-4 transition-transform group-hover:translate-x-1"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                </span>
              )}
            </button>
          </form>

          {/* Footer Link */}
          <div
            className={`mt-8 text-center text-sm font-medium ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Already have an account?{' '}
            <Link
              to="/login"
              className={`hover:underline decoration-2 underline-offset-4 transition-colors ${
                  isDark ? 'text-emerald-400 hover:text-emerald-300' : 'text-emerald-600 hover:text-emerald-700'
              }`}
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}