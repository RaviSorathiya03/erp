import React, { useEffect, useMemo, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchSalaryRecords, calculateSalary, initSalaryRates, updateSalaryDetails, fetchAllLoanTransactions } from '../api/salary';
import { useTheme } from '../context/ThemeContext';
import { SalaryModal } from '../components/salary/SalaryModal';
import DisburseLoanModal from '../components/salary/DisburseLoanModal';
import { LoanTransactionsTable } from '../components/salary/LoanTransactionsTable';

export function SalaryPage() {
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const queryClient = useQueryClient();

  // --- Filter State ---
  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1; // 1-12

  const [selectedYear, setSelectedYear] = useState(currentYear);
  const [selectedMonth, setSelectedMonth] = useState(currentMonth);
  const [searchQuery, setSearchQuery] = useState('');

  // Modal states
  const [showSalaryModal, setShowSalaryModal] = useState(false);
  const [showDisburseLoanModal, setShowDisburseLoanModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Tab state for switching between Salary and Loan Transactions
  const [activeTab, setActiveTab] = useState('salary');

  // --- Additional Settings State ---
  const [overtimeMultiplier, setOvertimeMultiplier] = useState(1.5);
  const [latePenaltyPerMin, setLatePenaltyPerMin] = useState(0.0);
  const [graceMinutes, setGraceMinutes] = useState(0);

  // --- Fetch Salary Data ---
  const {
    data: salaryData,
    isLoading,
    isError,
    error,
  } = useQuery({
    queryKey: ['salary', selectedMonth, selectedYear],
    queryFn: () => fetchSalaryRecords(selectedMonth, selectedYear),
  });

  // --- Fetch Loan Transactions ---
  const {
    data: loanTransactionsData,
    isLoading: isLoadingTransactions,
  } = useQuery({
    queryKey: ['loanTransactions', selectedMonth, selectedYear],
    queryFn: () => fetchAllLoanTransactions(selectedMonth, selectedYear),
    enabled: activeTab === 'transactions', // Only fetch when on transactions tab
  });

  // --- Mutations (Actions) ---
  const calculateMutation = useMutation({
    mutationFn: () => calculateSalary(selectedMonth, selectedYear, {
      overtime_rate_multiplier: overtimeMultiplier,
      late_penalty_per_minute: latePenaltyPerMin,
      grace_period_minutes: graceMinutes
    }),
    onSuccess: () => queryClient.invalidateQueries(['salary', selectedMonth, selectedYear]),
  });

  const initMutation = useMutation({
    mutationFn: () => initSalaryRates(selectedMonth, selectedYear, 150, null, {
      overtime_rate_multiplier: overtimeMultiplier,
      late_penalty_per_minute: latePenaltyPerMin,
      grace_period_minutes: graceMinutes
    }),
    onSuccess: () => queryClient.invalidateQueries(['salary', selectedMonth, selectedYear]),
  });

  const updateStatusMutation = useMutation({
    mutationFn: ({ id, status }) => updateSalaryDetails(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries(['salary', selectedMonth, selectedYear]);
    },
  });

  // --- Derived State ---
  const filteredData = useMemo(() => {
    if (!salaryData || !Array.isArray(salaryData)) return [];

    let list = [...salaryData];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(
        (rec) =>
          rec.employee_name?.toLowerCase().includes(q) ||
          String(rec.emp_code).toLowerCase().includes(q)
      );
    }
    return list;
  }, [salaryData, searchQuery]);

  // --- Stats ---
  const stats = useMemo(() => {
    if (!salaryData || !Array.isArray(salaryData)) return { totalPayout: 0, paidCount: 0, pendingCount: 0 };
    return {
      totalPayout: salaryData.reduce((acc, curr) => acc + Number(curr.total_salary || 0), 0),
      paidCount: salaryData.filter(r => r.status === 'paid').length,
      pendingCount: salaryData.filter(r => r.status === 'pending').length,
    };
  }, [salaryData]);

  // Helper: Format Currency
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
    }).format(val || 0);
  };

  const getMonthName = (m) => {
    return new Date(0, m - 1).toLocaleString('default', { month: 'long' });
  };

  // --- Loading State ---
  if (isLoading) {
    return (
      <div className={`min-h-screen  transition-colors duration-500 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex justify-between items-end mb-8">
            <div className={`h-12 w-64 rounded-xl animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div className={`h-12 w-32 rounded-xl animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            {[1, 2, 3].map(i => (
              <div key={i} className={`h-36 rounded-3xl animate-pulse ${isDark ? 'bg-slate-900/50' : 'bg-white/50'} border ${isDark ? 'border-slate-800' : 'border-slate-200'}`} />
            ))}
          </div>
          <div className={`h-96 rounded-3xl animate-pulse ${isDark ? 'bg-slate-900/50' : 'bg-white/50'} border ${isDark ? 'border-slate-800' : 'border-slate-200'}`} />
        </div>
      </div>
    );
  }

  // --- Error State ---
  if (isError) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className={`max-w-md w-full rounded-3xl border p-8 text-center shadow-2xl ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
          <div className="w-16 h-16 bg-red-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className={`text-xl font-bold mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Connection Issue</h3>
          <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{error?.message || 'We encountered a problem fetching the salary data.'}</p>
          <button onClick={() => window.location.reload()} className="px-6 py-2 rounded-xl bg-slate-900 text-white font-medium hover:bg-slate-800 transition-colors">Try Again</button>
        </div>
      </div>
    )
  }

  return (
    <div className={`min-h-screen z-20 font-sans transition-colors duration-500 relative ${isDark ? 'bg-[#0B0F19] text-slate-200' : 'bg-[#F8FAFC] text-slate-800'}`}>

      {/* --- Ambient Background --- */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none z-0">
        {/* Subtle Grid */}
        <div className={`absolute inset-0 opacity-[0.03] ${isDark
          ? 'bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:32px_32px]'
          : 'bg-[linear-gradient(to_right,#00000012_1px,transparent_1px),linear-gradient(to_bottom,#00000012_1px,transparent_1px)] bg-[size:32px_32px]'
          }`} />
        {/* Glow Blobs */}
        <div className={`absolute -top-40 right-0 w-[600px] h-[600px] rounded-full blur-[120px] opacity-20 animate-pulse-slow ${isDark ? 'bg-purple-900' : 'bg-purple-200'}`} />
        <div className={`absolute top-40 left-[-100px] w-[500px] h-[500px] rounded-full blur-[120px] opacity-20 animate-pulse-slow ${isDark ? 'bg-blue-900' : 'bg-blue-200'}`} style={{ animationDelay: '1s' }} />
      </div>

      <div className="relative z-10 max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-10">

        {/* --- Header Section --- */}
        <div className="flex flex-col xl:flex-row xl:items-end justify-between mb-10 gap-8">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wider bg-gradient-to-r from-purple-500/10 to-blue-500/10 text-purple-600 border border-purple-500/10">
              Admin Portal
            </div>
            <h1 className={`text-4xl font-extrabold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Payroll <span className="text-transparent bg-clip-text bg-gradient-to-r from-purple-500 to-blue-500">Manager</span>
            </h1>
            <p className={`text-base max-w-lg ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
              Review timesheets, apply penalties, and process payouts for {getMonthName(selectedMonth)}.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 items-stretch sm:items-center">

            {/* Control Group: Time */}
            <div className={`flex items-center p-1.5 rounded-2xl border shadow-sm backdrop-blur-sm ${isDark ? 'bg-slate-900/50 border-slate-700/50' : 'bg-white/80 border-slate-200/60'}`}>
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(Number(e.target.value))}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold outline-none cursor-pointer transition-colors appearance-none text-center min-w-[120px] ${isDark
                  ? 'bg-slate-800 text-slate-100 hover:bg-slate-700'
                  : 'bg-slate-100 text-slate-900 hover:bg-slate-200'
                  }`}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                  <option key={m} value={m}>{getMonthName(m)}</option>
                ))}
              </select>
              <div className="w-px h-6 mx-2 bg-slate-500/20"></div>
              <select
                value={selectedYear}
                onChange={(e) => setSelectedYear(Number(e.target.value))}
                className={`px-4 py-2.5 rounded-xl text-sm font-semibold outline-none cursor-pointer transition-colors appearance-none ${isDark
                  ? 'text-slate-300 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
                  }`}
              >
                {[currentYear, currentYear - 1, currentYear - 2].map(y => (
                  <option key={y} value={y}>{y}</option>
                ))}
              </select>
            </div>

            {/* Control Group: Variables */}
            <div className={`hidden lg:flex items-center gap-2 p-2 rounded-2xl border backdrop-blur-sm ${isDark ? 'bg-slate-900/50 border-slate-700/50' : 'bg-white/80 border-slate-200/60'}`}>

              {/* Variable Input Component */}
              {[
                { label: 'OT Multiplier', val: overtimeMultiplier, set: setOvertimeMultiplier, step: 0.1, icon: '×' },
                { label: 'Late ₹/Min', val: latePenaltyPerMin, set: setLatePenaltyPerMin, step: 0.5, icon: '₹' },
                { label: 'Grace Min', val: graceMinutes, set: setGraceMinutes, step: 1, icon: 'm' },
              ].map((item, idx) => (
                <div key={idx} className={`relative flex items-center group px-3 py-1.5 rounded-xl border transition-all ${isDark ? 'bg-slate-950/50 border-slate-800 focus-within:border-purple-500/50' : 'bg-slate-50 border-slate-200 focus-within:border-purple-400'}`}>
                  <label className="text-[10px] uppercase font-bold text-slate-500 mr-2">{item.label}</label>
                  <input
                    type="number"
                    step={item.step}
                    min="0"
                    value={item.val}
                    onChange={(e) => item.set(Number(e.target.value))}
                    className={`w-12 bg-transparent text-sm font-mono font-bold outline-none text-right ${isDark ? 'text-white' : 'text-slate-800'}`}
                  />
                </div>
              ))}
            </div>

            {/* Action Button */}
            <button
              onClick={() => calculateMutation.mutate()}
              disabled={calculateMutation.isLoading}
              className="relative overflow-hidden group px-6 py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg shadow-purple-500/30 transition-all hover:scale-[1.02] hover:shadow-purple-500/50 active:scale-95 disabled:opacity-70 disabled:cursor-not-allowed"
            >
              <div className="absolute inset-0 bg-white/20 translate-y-full group-hover:translate-y-0 transition-transform duration-300"></div>
              <div className="relative flex items-center gap-2 text-sm font-bold">
                {calculateMutation.isLoading ? (
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                ) : (
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                )}
                Recalculate
              </div>
            </button>
          </div>
        </div>

        {/* --- Stats Cards --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {/* Total Payout */}
          <div className={`relative overflow-hidden rounded-[2rem] border p-6 transition-all duration-300 hover:-translate-y-1 ${isDark
            ? 'bg-slate-900/60 border-slate-800 shadow-2xl shadow-slate-950/50'
            : 'bg-white border-white/60 shadow-xl shadow-slate-200/50'
            }`}>
            <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 rounded-full blur-3xl -mr-8 -mt-8"></div>
            <div className="relative z-10">
              <p className={`text-sm font-medium mb-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Disbursement</p>
              <h2 className={`text-4xl font-extrabold tracking-tight font-mono ${isDark ? 'text-white' : 'text-slate-900'}`}>
                {formatCurrency(stats.totalPayout)}
              </h2>
              <div className="mt-4 flex items-center gap-2">
                <div className={`h-1.5 flex-1 rounded-full ${isDark ? 'bg-slate-800' : 'bg-slate-100'}`}>
                  <div className="h-full rounded-full bg-blue-500" style={{ width: '70%' }}></div>
                </div>
                <span className="text-xs font-semibold text-blue-500">Active</span>
              </div>
            </div>
          </div>

          {/* Status Breakdown */}
          <div className={`md:col-span-2 relative overflow-hidden rounded-[2rem] border p-6 flex items-center justify-between ${isDark
            ? 'bg-slate-900/60 border-slate-800 shadow-2xl shadow-slate-950/50'
            : 'bg-white border-white/60 shadow-xl shadow-slate-200/50'
            }`}>
            <div className="flex gap-12 w-full">
              {/* Paid */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`flex items-center justify-center w-8 h-8 rounded-full ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" /></svg>
                  </span>
                  <span className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Settled</span>
                </div>
                <div className={`text-3xl font-bold font-mono ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>{stats.paidCount}</div>
              </div>

              <div className={`w-px ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`}></div>

              {/* Pending */}
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <span className={`flex items-center justify-center w-8 h-8 rounded-full ${isDark ? 'bg-amber-500/20 text-amber-400' : 'bg-amber-100 text-amber-600'}`}>
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                  </span>
                  <span className={`text-sm font-semibold ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>Pending</span>
                </div>
                <div className={`text-3xl font-bold font-mono ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>{stats.pendingCount}</div>
              </div>
            </div>
          </div>
        </div>

        {/* --- Toolbar & Search --- */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          {/* Tabs */}
          <div className={`flex p-1 rounded-xl border ${isDark ? 'bg-slate-900/50 border-slate-700' : 'bg-white border-slate-200'}`}>
            <button
              onClick={() => setActiveTab('salary')}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'salary'
                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                Salary Records
              </span>
            </button>
            <button
              onClick={() => setActiveTab('transactions')}
              className={`px-5 py-2.5 rounded-lg text-sm font-semibold transition-all ${activeTab === 'transactions'
                ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white shadow-lg'
                : isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                }`}
            >
              <span className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                Loan Transactions
                {loanTransactionsData?.stats?.transaction_count > 0 && (
                  <span className={`px-2 py-0.5 text-xs rounded-full ${isDark ? 'bg-purple-500/20 text-purple-300' : 'bg-purple-100 text-purple-700'}`}>
                    {loanTransactionsData.stats.transaction_count}
                  </span>
                )}
              </span>
            </button>
          </div>

          {/* Search (only show on salary tab) */}
          {activeTab === 'salary' && (
            <div className="relative group w-full max-w-md">
              <div className={`absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none transition-colors ${isDark ? 'text-slate-500 group-focus-within:text-purple-400' : 'text-slate-400 group-focus-within:text-purple-600'}`}>
                <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
              </div>
              <input
                type="text"
                placeholder="Search employees..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`w-full pl-12 pr-4 py-3 rounded-2xl border text-sm outline-none transition-all ${isDark
                  ? 'bg-slate-900/80 border-slate-700 text-slate-200 placeholder-slate-600 focus:border-purple-500/50 focus:ring-4 focus:ring-purple-500/10'
                  : 'bg-white border-slate-200 text-slate-700 placeholder-slate-400 focus:border-purple-500 focus:ring-4 focus:ring-purple-500/10'
                  }`}
              />
            </div>
          )}

          {/* Mobile View Settings (Visible only on small screens) */}
          <div className="lg:hidden flex gap-2">
            <button className={`flex-1 p-3 rounded-xl text-xs font-bold border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-white border-slate-200 text-slate-600'}`}>
              Adjust Rates
            </button>
          </div>
        </div>

        {/* --- Main Data Table (Salary) --- */}
        {activeTab === 'salary' && (
          <div className={`rounded-[2rem] border overflow-hidden backdrop-blur-xl ${isDark
            ? 'bg-slate-900/70 border-slate-800 shadow-xl'
            : 'bg-white/80 border-white/60 shadow-xl shadow-slate-200/50'
            }`}>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className={`border-b text-xs font-bold uppercase tracking-wider ${isDark
                    ? 'border-slate-800 text-slate-400 bg-slate-900/50'
                    : 'border-slate-200/60 text-slate-500 bg-slate-50/50'
                    }`}>
                    <th className="px-8 py-5 text-left first:pl-8">Employee</th>
                    <th className="px-4 py-5 text-left">Role</th>
                    <th className="px-4 py-5 text-right">Hourly Rate</th>
                    <th className="px-4 py-5 text-center">Hours</th>
                    <th className="px-4 py-5 text-right">OT Pay</th>
                    <th className="px-4 py-5 text-center">Penalties</th>
                    <th className="px-4 py-5 text-right">Net Pay</th>
                    <th className="px-4 py-5 text-center">Status</th>
                    <th className="px-4 py-5 text-center">Actions</th>
                    <th className="px-4 py-5 text-right pr-8">Updated</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800/50' : 'divide-slate-200/50'}`}>
                  {filteredData.length > 0 ? (
                    filteredData.map((record) => (
                      <tr
                        key={record.id}
                        className={`group transition-all duration-200 ${isDark ? 'hover:bg-slate-800/40' : 'hover:bg-purple-50/30'
                          }`}
                      >
                        {/* Name */}
                        <td className="px-8 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-4">
                            <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-xs font-bold shadow-inner text-white bg-gradient-to-br ${isDark ? 'from-slate-700 to-slate-800' : 'from-slate-400 to-slate-500'
                              }`}>
                              {record.employee_name?.slice(0, 2)?.toUpperCase()}
                            </div>
                            <div>
                              <div className={`text-sm font-bold ${isDark ? 'text-slate-100' : 'text-slate-800'}`}>
                                {record.employee_name}
                              </div>
                              <div className={`text-[11px] font-mono opacity-60 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                                #{record.emp_code}
                              </div>
                            </div>
                          </div>
                        </td>

                        {/* Position */}
                        <td className="px-4 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-medium border ${isDark
                            ? 'bg-slate-800/50 border-slate-700 text-slate-300'
                            : 'bg-white border-slate-200 text-slate-600 shadow-sm'
                            }`}>
                            {record.position || 'Staff'}
                          </span>
                        </td>

                        {/* Rate */}
                        <td className="px-4 py-4 whitespace-nowrap text-right">
                          <div className={`text-sm font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                            {formatCurrency(record.hourly_rate)}
                          </div>
                        </td>

                        {/* Hours */}
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          <div className="flex flex-col items-center">
                            <span className={`font-mono font-bold text-sm ${Number(record.total_hours) > 0 ? (isDark ? 'text-blue-400' : 'text-blue-600') : 'text-slate-400'}`}>
                              {record.total_hours}
                            </span>
                            {Number(record.overtime_hours) > 0 && (
                              <span className="text-[10px] text-purple-500 font-medium">
                                +{record.overtime_hours} OT
                              </span>
                            )}
                          </div>
                        </td>

                        {/* OT Pay */}
                        <td className="px-4 py-4 whitespace-nowrap text-right">
                          <div className={`text-sm font-mono ${Number(record.overtime_pay) > 0 ? 'text-purple-500' : 'text-slate-400 opacity-50'}`}>
                            {Number(record.overtime_pay) > 0 ? formatCurrency(record.overtime_pay) : '-'}
                          </div>
                        </td>

                        {/* Penalties (Combined Late min + Cost) */}
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          {Number(record.late_minutes) > 0 ? (
                            <div className="inline-flex flex-col items-end">
                              <span className="text-[10px] text-red-500 font-medium">{record.late_minutes}m late</span>
                              <span className="text-xs font-mono text-red-500/80">-{formatCurrency(record.late_penalty)}</span>
                            </div>
                          ) : (
                            <span className="text-slate-400 opacity-30 text-lg">•</span>
                          )}
                        </td>

                        {/* Net Salary */}
                        <td className="px-4 py-4 whitespace-nowrap text-right">
                          <div className={`text-base font-bold font-mono tracking-tight ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                            {formatCurrency(record.net_pay ?? record.total_salary)}
                          </div>
                        </td>

                        {/* Status Action */}
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          <button
                            onClick={() => updateStatusMutation.mutate({ id: record.id, status: record.status === 'paid' ? 'pending' : 'paid' })}
                            disabled={updateStatusMutation.isLoading}
                            className={`group/btn relative inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wide border transition-all hover:scale-105 active:scale-95 ${record.status === 'paid'
                              ? isDark
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100'
                              : isDark
                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                                : 'border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100'
                              }`}
                          >
                            <span className={`w-1.5 h-1.5 rounded-full shadow-[0_0_8px] ${record.status === 'paid' ? 'bg-emerald-500 shadow-emerald-500' : 'bg-amber-500 shadow-amber-500'}`}></span>
                            {record.status === 'paid' ? 'Paid' : 'Pending'}

                            {/* Hover Icon Overlay */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover/btn:opacity-100 transition-opacity backdrop-blur-md rounded-full bg-inherit">
                              <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            </div>
                          </button>
                        </td>

                        {/* Actions Column */}
                        <td className="px-4 py-4 whitespace-nowrap text-center">
                          <div className="flex items-center justify-center gap-2">
                            {/* Edit Salary Button */}
                            <button
                              onClick={() => {
                                setSelectedEmployee({ id: record.employee_id, name: record.employee_name });
                                setShowSalaryModal(true);
                              }}
                              className={`group/edit p-2 rounded-lg border transition-all hover:scale-110 active:scale-95 ${isDark
                                ? 'border-blue-500/30 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20'
                                : 'border-blue-200 bg-blue-50 text-blue-600 hover:bg-blue-100'
                                }`}
                              title="Edit Salary Details"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
                              </svg>
                            </button>

                            {/* Disburse Loan Button */}
                            <button
                              onClick={() => {
                                setSelectedEmployee({
                                  id: record.employee_id,
                                  name: record.employee_name,
                                  salaryId: record.id
                                });
                                setShowDisburseLoanModal(true);
                              }}
                              className={`group/loan p-2 rounded-lg border transition-all hover:scale-110 active:scale-95 ${isDark
                                ? 'border-amber-500/30 bg-amber-500/10 text-amber-400 hover:bg-amber-500/20'
                                : 'border-amber-200 bg-amber-50 text-amber-600 hover:bg-amber-100'
                                }`}
                              title="Disburse Loan"
                            >
                              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                            </button>
                          </div>
                        </td>

                        {/* Updated */}
                        <td className="px-4 py-4 whitespace-nowrap text-right text-[10px] text-slate-500 pr-8">
                          {new Date(record.updated_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="py-24 text-center">
                        <div className="flex flex-col items-center justify-center gap-4">
                          <div className={`p-6 rounded-full ${isDark ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                            <svg className={`w-10 h-10 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                            </svg>
                          </div>
                          <div>
                            <p className={`text-lg font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>No Records Found</p>
                            <p className={`text-sm ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                              Nothing to show for {getMonthName(selectedMonth)} {selectedYear}.
                            </p>
                          </div>
                          <button
                            onClick={() => initMutation.mutate()}
                            disabled={initMutation.isLoading}
                            className="px-5 py-2 rounded-xl text-sm font-semibold bg-purple-600 text-white hover:bg-purple-500 transition-colors shadow-lg shadow-purple-500/25"
                          >
                            {initMutation.isLoading ? 'Initializing...' : 'Initialize Data'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* --- Loan Transactions View --- */}
        {activeTab === 'transactions' && (
          <div className="space-y-6">
            {/* Stats Cards */}
            {loanTransactionsData?.stats && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Total Disbursed */}
                <div className={`rounded-2xl border p-5 ${isDark
                  ? 'bg-amber-500/10 border-amber-500/20'
                  : 'bg-amber-50 border-amber-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-amber-500/20' : 'bg-amber-100'}`}>
                      <svg className="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m0-16l-4 4m4-4l4 4" />
                      </svg>
                    </div>
                    <div>
                      <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-amber-400/70' : 'text-amber-600'}`}>Total Disbursed</p>
                      <p className={`text-xl font-bold font-mono ${isDark ? 'text-amber-400' : 'text-amber-700'}`}>
                        ₹{Number(loanTransactionsData.stats.total_disbursed).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Total Repaid */}
                <div className={`rounded-2xl border p-5 ${isDark
                  ? 'bg-emerald-500/10 border-emerald-500/20'
                  : 'bg-emerald-50 border-emerald-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-emerald-500/20' : 'bg-emerald-100'}`}>
                      <svg className="w-5 h-5 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 20V4m0 16l4-4m-4 4l-4-4" />
                      </svg>
                    </div>
                    <div>
                      <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-emerald-400/70' : 'text-emerald-600'}`}>Total Repaid</p>
                      <p className={`text-xl font-bold font-mono ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        ₹{Number(loanTransactionsData.stats.total_repaid).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Net Outstanding */}
                <div className={`rounded-2xl border p-5 ${isDark
                  ? 'bg-purple-500/10 border-purple-500/20'
                  : 'bg-purple-50 border-purple-200'
                  }`}>
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${isDark ? 'bg-purple-500/20' : 'bg-purple-100'}`}>
                      <svg className="w-5 h-5 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                    </div>
                    <div>
                      <p className={`text-xs font-medium uppercase tracking-wider ${isDark ? 'text-purple-400/70' : 'text-purple-600'}`}>Net Change</p>
                      <p className={`text-xl font-bold font-mono ${isDark ? 'text-purple-400' : 'text-purple-700'}`}>
                        ₹{Number(loanTransactionsData.stats.total_disbursed - loanTransactionsData.stats.total_repaid).toLocaleString('en-IN')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Transactions Table */}
            <div className={`rounded-[2rem] border overflow-hidden backdrop-blur-xl ${isDark
              ? 'bg-slate-900/70 border-slate-800 shadow-xl'
              : 'bg-white/80 border-white/60 shadow-xl shadow-slate-200/50'
              }`}>
              <LoanTransactionsTable
                transactions={loanTransactionsData?.transactions || []}
                isLoading={isLoadingTransactions}
                showEmployee={true}
              />
            </div>
          </div>
        )}

        {/* Modals */}
        {selectedEmployee && (
          <>
            <SalaryModal
              isOpen={showSalaryModal}
              onClose={() => {
                setShowSalaryModal(false);
                setSelectedEmployee(null);
              }}
              employeeId={selectedEmployee.id}
              employeeName={selectedEmployee.name}
            />

            <DisburseLoanModal
              isOpen={showDisburseLoanModal}
              onClose={() => {
                setShowDisburseLoanModal(false);
                setSelectedEmployee(null);
              }}
              salaryId={selectedEmployee.salaryId}
              employeeName={selectedEmployee.name}
              onSuccess={() => {
                queryClient.invalidateQueries(['salary', selectedMonth, selectedYear]);
                queryClient.invalidateQueries(['loanTransactions', selectedMonth, selectedYear]);
              }}
            />
          </>
        )}

      </div>
    </div>
  );
}