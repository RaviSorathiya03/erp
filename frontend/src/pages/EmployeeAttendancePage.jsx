import React, { useEffect, useRef, useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { gsap } from 'gsap';
import { fetchEmployees } from '../api/employees';
import { fetchEmployeeAttendance } from '../api/attendance';
import { useTheme } from '../context/ThemeContext';
import { SalaryModal } from '../components/salary/SalaryModal';
import DisburseLoanByEmployeeModal from '../components/salary/DisburseLoanByEmployeeModal';

export function EmployeeAttendancePage() {
  const { id } = useParams();
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  // Date range state
  const [fromDate, setFromDate] = useState(() => {
    const date = new Date();
    date.setMonth(date.getMonth() - 1); // Default to last month
    return date.toISOString().split('T')[0];
  });
  const [toDate, setToDate] = useState(() => {
    return new Date().toISOString().split('T')[0];
  });

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Tooltip State
  const [hoveredDateInfo, setHoveredDateInfo] = useState(null);

  // Salary Modal State
  const [isSalaryModalOpen, setIsSalaryModalOpen] = useState(false);

  // Loan Modal State
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);

  const {
    data: attendance,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['employee-attendance', id, fromDate, toDate],
    queryFn: () => fetchEmployeeAttendance(id, fromDate, toDate),
  });

  const { data: allEmployees } = useQuery({
    queryKey: ['employees'],
    queryFn: fetchEmployees,
  });

  const employee = useMemo(
    () => allEmployees?.find((e) => String(e.id) === String(id)),
    [allEmployees, id],
  );

  const containerRef = useRef(null);
  const cardRef = useRef(null);
  const rowsRef = useRef([]);
  const filterRef = useRef(null);
  const paginationRef = useRef(null);

  // --- Logic: Sort Ascending & Pagination ---

  // 1. Sort Data Ascending (Oldest First)
  const sortedAttendance = useMemo(() => {
    if (!attendance) return [];
    return [...attendance].sort((a, b) => {
      const dateA = new Date(a.DateString || a.date);
      const dateB = new Date(b.DateString || b.date);
      return dateA - dateB;
    });
  }, [attendance]);

  // 2. Slice Data for Current Page
  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return sortedAttendance.slice(startIndex, startIndex + itemsPerPage);
  }, [sortedAttendance, currentPage]);

  const totalPages = Math.ceil(sortedAttendance.length / itemsPerPage);

  // Reset to page 1 when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [fromDate, toDate]);

  // --- Animation Hooks ---

  useEffect(() => {
    if (containerRef.current) {
      gsap.fromTo(
        containerRef.current,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' },
      );
    }
    if (cardRef.current) {
      gsap.fromTo(
        cardRef.current,
        { y: 18, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.4,
          ease: 'power2.out',
          delay: 0.1,
        },
      );
    }
    if (filterRef.current) {
      gsap.fromTo(
        filterRef.current,
        { y: -10, opacity: 0 },
        {
          y: 0,
          opacity: 1,
          duration: 0.4,
          ease: 'power2.out',
          delay: 0.2,
        },
      );
    }
  }, []);

  // Animate rows whenever the PAGE data changes
  useEffect(() => {
    if (paginatedData && paginatedData.length) {
      // Reset refs array to match new data length
      rowsRef.current = rowsRef.current.slice(0, paginatedData.length);

      gsap.fromTo(
        rowsRef.current,
        { x: -20, opacity: 0 },
        {
          x: 0,
          opacity: 1,
          duration: 0.4,
          stagger: 0.05,
          ease: 'power2.out',
          clearProps: 'all' // Clear props to prevent conflict with hover effects
        },
      );
    }
  }, [paginatedData, currentPage]); // Re-run on page change

  const handleFilterChange = () => {
    refetch();
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 1 && newPage <= totalPages) {
      setCurrentPage(newPage);
    }
  };

  const getStatusBadge = (status) => {
    const statusMap = {
      'P': { label: 'Present', color: 'emerald' },
      'A': { label: 'Absent', color: 'red' },
      'L': { label: 'Leave', color: 'amber' },
      'H': { label: 'Holiday', color: 'blue' },
    };

    const statusInfo = statusMap[status] || { label: status || '-', color: 'slate' };

    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 border text-[10px] font-bold uppercase tracking-wider transition-transform hover:scale-105 ${statusInfo.color === 'emerald'
          ? 'border-emerald-500/30 text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-500/10'
          : statusInfo.color === 'red'
            ? 'border-red-500/30 text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10'
            : statusInfo.color === 'amber'
              ? 'border-amber-500/30 text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10'
              : statusInfo.color === 'blue'
                ? 'border-blue-500/30 text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-500/10'
                : 'border-slate-300 dark:border-slate-600 text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800'
          }`}
      >
        <span className={`w-1.5 h-1.5 rounded-full ${statusInfo.color === 'emerald' ? 'bg-emerald-500' :
          statusInfo.color === 'red' ? 'bg-red-500' :
            statusInfo.color === 'amber' ? 'bg-amber-500' :
              statusInfo.color === 'blue' ? 'bg-blue-500' : 'bg-slate-400'
          }`}></span>
        {statusInfo.label}
      </span>
    );
  };

  // Calculate statistics
  const stats = useMemo(() => {
    if (!attendance || attendance.length === 0) {
      return { present: 0, absent: 0, leave: 0, total: 0 };
    }
    return {
      present: attendance.filter((a) => a.Status === 'P').length,
      absent: attendance.filter((a) => a.Status === 'A').length,
      leave: attendance.filter((a) => a.Status === 'L').length,
      total: attendance.length,
    };
  }, [attendance]);

  if (isLoading) {
    return (
      <div className={`min-h-screen transition-colors duration-500 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className={`h-6 w-32 mb-8 rounded animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
          <div className="grid gap-6 lg:grid-cols-[320px,1fr]">
            <div className={`h-96 rounded-3xl animate-pulse ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border`} />
            <div className={`h-96 rounded-3xl animate-pulse ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'} border`} />
          </div>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className={`max-w-md w-full rounded-2xl border p-6 text-center ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'}`}>
          <div className="text-red-500 mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Error Loading Attendance</h3>
          <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{error?.message || 'Unknown error occurred'}</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen z-0 transition-colors duration-500 relative ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>

      {/* Background Ambient Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute inset-0 opacity-[0.03] ${isDark
          ? 'bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]'
          : 'bg-[linear-gradient(to_right,#00000012_1px,transparent_1px),linear-gradient(to_bottom,#00000012_1px,transparent_1px)] bg-[size:24px_24px]'
          }`} />
        <div className={`absolute top-0 left-0 w-[500px] h-[500px] rounded-full blur-[100px] opacity-20 mix-blend-screen ${isDark ? 'bg-blue-600/30' : 'bg-blue-400/30'}`} />
        <div className={`absolute bottom-0 right-0 w-[500px] h-[500px] rounded-full blur-[100px] opacity-20 mix-blend-screen ${isDark ? 'bg-purple-600/30' : 'bg-purple-400/30'}`} />
      </div>

      <div ref={containerRef} className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 py-5 relative z-10">

        {/* Navigation */}
        <div className="mb-8">
          <Link
            to="/employees"
            className={`inline-flex items-center gap-2 text-sm font-medium transition-colors group ${isDark
              ? 'text-slate-400 hover:text-white'
              : 'text-slate-500 hover:text-slate-900'
              }`}
          >
            <div className={`p-1.5 rounded-lg transition-colors group-hover:bg-slate-100 dark:group-hover:bg-slate-800`}>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 transition-transform group-hover:-translate-x-1" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
            </div>
            Back to Directory
          </Link>
        </div>

        <div className="grid gap-8 lg:grid-cols-[minmax(0,320px),minmax(0,1fr)] items-start">

          {/* LEFT COLUMN: Employee Info Card */}
          <section
            ref={cardRef}
            className={`sticky top-8 rounded-3xl border backdrop-blur-xl shadow-xl overflow-hidden ${isDark
              ? 'bg-slate-900/60 border-slate-800 shadow-black/20'
              : 'bg-white/70 border-white/60 shadow-slate-200/50'
              }`}
          >
            {/* Card Header Gradient */}
            <div className="h-24 bg-gradient-to-br from-blue-600 to-purple-600 relative">
              <div className="absolute inset-0 bg-[url('https://grainy-gradients.vercel.app/noise.svg')] opacity-20"></div>
            </div>

            <div className="px-6 pb-6 -mt-12 relative">
              <div className="flex items-end justify-between mb-4">
                <div className={`h-24 w-24 rounded-2xl flex items-center justify-center text-3xl font-bold shadow-lg ring-4 ${isDark ? 'bg-slate-800 text-slate-200 ring-slate-900' : 'bg-white text-slate-700 ring-white'
                  }`}>
                  {employee?.name?.slice(0, 2)?.toUpperCase() || 'EM'}
                </div>
                <div className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide border ${employee?.is_active
                  ? isDark ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  : isDark ? 'bg-slate-800 border-slate-700 text-slate-400' : 'bg-slate-100 border-slate-200 text-slate-500'
                  }`}>
                  {employee?.is_active ? 'Active' : 'Inactive'}
                </div>
              </div>

              <div>
                <h1 className={`text-2xl font-bold tracking-tight mb-1 ${isDark ? 'text-white' : 'text-slate-900'}`}>
                  {employee?.name || 'Employee Name'}
                </h1>
                <p className={`text-sm font-mono mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  ID: {employee?.emp_code || '---'}
                </p>

                {/* Action Buttons */}
                <div className="flex gap-3 mb-6">
                  <button
                    onClick={() => setIsSalaryModalOpen(true)}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 active:translate-y-0 ${isDark
                      ? 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-blue-500/20 hover:shadow-blue-500/30'
                      : 'bg-gradient-to-r from-blue-600 to-blue-500 text-white shadow-blue-500/30 hover:shadow-blue-500/40'
                      }`}
                  >
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                      <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.312-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.312.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
                    </svg>
                    Salary
                  </button>
                  <button
                    onClick={() => setIsLoanModalOpen(true)}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all shadow-lg hover:-translate-y-0.5 active:translate-y-0 ${isDark
                      ? 'bg-gradient-to-r from-amber-600 to-orange-500 text-white shadow-amber-500/20 hover:shadow-amber-500/30'
                      : 'bg-gradient-to-r from-amber-600 to-orange-500 text-white shadow-amber-500/30 hover:shadow-amber-500/40'
                      }`}
                  >
                    <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    Borrow
                  </button>
                </div>
              </div>

              {/* Details List */}
              <div className={`space-y-4 py-6 border-t border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
                {[
                  { label: 'Email', value: employee?.email, icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> },
                  { label: 'Phone', value: employee?.phone, icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" /></svg> },
                  { label: 'Role', value: employee?.position, icon: <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" /></svg> },
                ].map((item, i) => (
                  <div key={i} className="flex items-center gap-3">
                    <div className={`p-2 rounded-lg ${isDark ? 'bg-slate-800 text-slate-400' : 'bg-slate-50 text-slate-500'}`}>
                      {item.icon}
                    </div>
                    <div className="overflow-hidden">
                      <div className={`text-xs font-medium uppercase tracking-wider mb-0.5 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                        {item.label}
                      </div>
                      <div className={`text-sm truncate font-medium ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>
                        {item.value || 'Not provided'}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Statistics Grid */}
              {stats.total > 0 && (
                <div className="pt-6">
                  <h3 className={`text-xs font-bold uppercase tracking-wide mb-4 ${isDark ? 'text-slate-500' : 'text-slate-400'}`}>
                    Attendance Summary
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-slate-800/40 border-slate-700' : 'bg-slate-50 border-slate-100'}`}>
                      <div className={`text-2xl font-bold mb-1 ${isDark ? 'text-slate-200' : 'text-slate-700'}`}>{stats.total}</div>
                      <div className={`text-xs font-medium ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Total Days</div>
                    </div>
                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-emerald-500/10 border-emerald-500/20' : 'bg-emerald-50 border-emerald-100'}`}>
                      <div className="text-2xl font-bold mb-1 text-emerald-500">{stats.present}</div>
                      <div className="text-xs font-medium text-emerald-600 dark:text-emerald-400">Present</div>
                    </div>
                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-100'}`}>
                      <div className="text-2xl font-bold mb-1 text-red-500">{stats.absent}</div>
                      <div className="text-xs font-medium text-red-600 dark:text-red-400">Absent</div>
                    </div>
                    <div className={`p-4 rounded-2xl border ${isDark ? 'bg-amber-500/10 border-amber-500/20' : 'bg-amber-50 border-amber-100'}`}>
                      <div className="text-2xl font-bold mb-1 text-amber-500">{stats.leave}</div>
                      <div className="text-xs font-medium text-amber-600 dark:text-amber-400">Leave</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* RIGHT COLUMN: Attendance Table */}
          <section className={`rounded-3xl border backdrop-blur-xl shadow-xl overflow-hidden flex flex-col min-h-[600px] ${isDark
            ? 'bg-slate-900/60 border-slate-800 shadow-black/20'
            : 'bg-white/70 border-white/60 shadow-slate-200/50'
            }`}>

            {/* Table Header & Filters */}
            <header className={`px-6 py-6 border-b ${isDark ? 'border-slate-800' : 'border-slate-100'}`}>
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                <div>
                  <h2 className={`text-lg font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Attendance History
                  </h2>
                  <p className={`text-sm mt-1 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    Showing records for selected date range
                  </p>
                </div>

                {/* Date Range Filter */}
                <div ref={filterRef} className="flex flex-wrap items-end gap-3 bg-slate-100 dark:bg-slate-800/50 p-2 rounded-2xl">
                  <div className="flex-1 min-w-[130px]">
                    <input
                      type="date"
                      value={fromDate}
                      onChange={(e) => setFromDate(e.target.value)}
                      onBlur={handleFilterChange}
                      className={`w-full px-3 py-2 text-xs font-medium rounded-xl border outline-none transition-all ${isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-200 focus:border-blue-500'
                        : 'bg-white border-slate-200 text-slate-700 focus:border-blue-500'
                        }`}
                    />
                  </div>
                  <span className={`text-slate-400 mb-2 font-medium`}>to</span>
                  <div className="flex-1 min-w-[130px]">
                    <input
                      type="date"
                      value={toDate}
                      onChange={(e) => setToDate(e.target.value)}
                      onBlur={handleFilterChange}
                      max={new Date().toISOString().split('T')[0]}
                      className={`w-full px-3 py-2 text-xs font-medium rounded-xl border outline-none transition-all ${isDark
                        ? 'bg-slate-900 border-slate-700 text-slate-200 focus:border-blue-500'
                        : 'bg-white border-slate-200 text-slate-700 focus:border-blue-500'
                        }`}
                    />
                  </div>
                  <button
                    onClick={handleFilterChange}
                    className="px-4 py-2 text-xs font-bold uppercase tracking-wider rounded-xl bg-blue-600 text-white hover:bg-blue-500 transition-colors shadow-lg shadow-blue-500/20"
                  >
                    Go
                  </button>
                </div>
              </div>
            </header>

            <div className="overflow-x-auto flex-grow relative">
              <table className="min-w-full text-left border-collapse">
                <thead>
                  <tr className={`text-[10px] uppercase tracking-wider font-bold ${isDark ? 'text-slate-400 bg-slate-800/50' : 'text-slate-500 bg-slate-50/80'
                    }`}>
                    <th className="px-6 py-4 rounded-tl-lg">Date</th>
                    <th className="px-6 py-4">In Time</th>
                    <th className="px-6 py-4">Out Time</th>
                    <th className="px-6 py-4">Work Hours</th>
                    <th className="px-6 py-4">Over Time</th>
                    <th className="px-6 py-4">Status</th>
                    <th className="px-6 py-4">Late / Early</th>
                    <th className="px-6 py-4 rounded-tr-lg">Remark</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDark ? 'divide-slate-800' : 'divide-slate-100'}`}>
                  {paginatedData?.map((row, idx) => (
                    <tr
                      key={idx}
                      ref={(el) => { rowsRef.current[idx] = el; }}
                      className={`group transition-colors ${isDark ? 'hover:bg-slate-800/30' : 'hover:bg-blue-50/50'
                        }`}
                    >
                      {/* DATE CELL WITH HOVER TOOLTIP */}
                      <td
                        className={`px-6 py-4 font-semibold whitespace-nowrap relative cursor-help ${isDark ? 'text-slate-200' : 'text-slate-700'}`}
                        onMouseEnter={() => {
                          const inCount = row.punches?.filter(p => p.type === 'IN').length || (row.INTime ? 1 : 0);
                          const outCount = row.punches?.filter(p => p.type === 'OUT').length || (row.OUTTime ? 1 : 0);
                          setHoveredDateInfo({ idx, inCount, outCount });
                        }}
                        onMouseLeave={() => setHoveredDateInfo(null)}
                      >
                        <div className="flex flex-col">
                          <span>{row.DateString}</span>
                          <span className="text-[10px] font-normal text-slate-400">
                            {new Date(row.DateString || row.date).toLocaleDateString('en-US', { weekday: 'long' })}
                          </span>
                        </div>

                        {/* TOOLTIP COMPONENT */}
                        {hoveredDateInfo && hoveredDateInfo.idx === idx && (
                          <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 z-50 pointer-events-none">
                            <div className={`px-4 py-2 rounded-xl shadow-xl border text-[10px] flex gap-4 animate-in fade-in slide-in-from-bottom-2 ${isDark ? 'bg-slate-800 border-slate-700 text-slate-200 shadow-black/50' : 'bg-white border-slate-200 text-slate-700 shadow-xl'
                              }`}>
                              <div className="flex flex-col items-center">
                                <span className="text-emerald-500 font-bold text-lg leading-none">{hoveredDateInfo.inCount}</span>
                                <span className="uppercase text-[9px] font-bold opacity-60">Punch In</span>
                              </div>
                              <div className={`w-px h-full mx-1 ${isDark ? 'bg-slate-700' : 'bg-slate-200'}`}></div>
                              <div className="flex flex-col items-center">
                                <span className="text-red-500 font-bold text-lg leading-none">{hoveredDateInfo.outCount}</span>
                                <span className="uppercase text-[9px] font-bold opacity-60">Punch Out</span>
                              </div>
                            </div>
                            {/* Arrow */}
                            <div className={`w-3 h-3 rotate-45 absolute left-1/2 -translate-x-1/2 -bottom-1.5 border-r border-b ${isDark ? 'bg-slate-800 border-slate-700' : 'bg-white border-slate-200'
                              }`}></div>
                          </div>
                        )}
                      </td>

                      <td className="px-6 py-4 whitespace-nowrap">
                        {row.INTime ? (
                          <span className="font-mono text-xs font-semibold text-emerald-500 dark:text-emerald-400 bg-emerald-500/10 px-2 py-1 rounded">
                            {row.INTime}
                          </span>
                        ) : <span className="text-slate-300 dark:text-slate-600">-</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {row.OUTTime ? (
                          <span className="font-mono text-xs font-semibold text-red-500 dark:text-red-400 bg-red-500/10 px-2 py-1 rounded">
                            {row.OUTTime}
                          </span>
                        ) : <span className="text-slate-300 dark:text-slate-600">-</span>}
                      </td>
                      <td className={`px-6 py-4 font-mono text-xs whitespace-nowrap ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                        {row.WorkTime || '-'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {row.OverTime && row.OverTime !== '00:00' ? (
                          <span className="text-amber-500 font-mono text-xs font-bold">+{row.OverTime}</span>
                        ) : <span className="text-slate-300 dark:text-slate-600 font-mono text-xs">-</span>}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(row.Status)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="flex flex-col gap-1 text-[10px] font-mono">
                          {row.Late_In && row.Late_In !== '00:00' && (
                            <span className="text-red-500 font-semibold flex items-center gap-1">
                              L: {row.Late_In}
                            </span>
                          )}
                          {row.Erl_Out && row.Erl_Out !== '00:00' && (
                            <span className="text-orange-500 font-semibold flex items-center gap-1">
                              E: {row.Erl_Out}
                            </span>
                          )}
                          {!row.Late_In && !row.Erl_Out && <span className="text-slate-300 dark:text-slate-600">-</span>}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {row.Remark ? (
                          <span className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border ${isDark ? 'bg-slate-800 border-slate-700 text-slate-300' : 'bg-slate-100 border-slate-200 text-slate-600'
                            }`}>
                            {row.Remark}
                          </span>
                        ) : (
                          <span className="text-slate-300 dark:text-slate-600">-</span>
                        )}
                      </td>
                    </tr>
                  ))}

                  {/* Empty State */}
                  {(!attendance || attendance.length === 0) && (
                    <tr>
                      <td colSpan={10} className="px-6 py-24 text-center">
                        <div className="flex flex-col items-center justify-center">
                          <div className={`w-16 h-16 rounded-full flex items-center justify-center mb-4 ${isDark ? 'bg-slate-800 text-slate-600' : 'bg-slate-100 text-slate-400'
                            }`}>
                            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                          </div>
                          <p className={`text-base font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>No records found</p>
                          <p className={`text-sm mt-1 ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                            Adjust the date filters to see attendance history.
                          </p>
                        </div>
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {sortedAttendance && sortedAttendance.length > 0 && (
              <div className={`px-6 py-4 border-t flex items-center justify-between ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-100 bg-slate-50/50'}`}>
                <div className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                  Showing <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{(currentPage - 1) * itemsPerPage + 1}</span> to{' '}
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{Math.min(currentPage * itemsPerPage, sortedAttendance.length)}</span> of{' '}
                  <span className={`font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>{sortedAttendance.length}</span> entries
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-transparent'
                      : 'border-slate-200 text-slate-600 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:hover:shadow-none'
                      }`}
                  >
                    Previous
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                      let p = i + 1;
                      if (totalPages > 5 && currentPage > 3) {
                        p = currentPage - 2 + i;
                        if (p > totalPages) p = totalPages - (4 - i);
                      }
                      if (p < 1) p = i + 1; // Fallback

                      return (
                        <button
                          key={p}
                          onClick={() => handlePageChange(p)}
                          className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-bold transition-all ${currentPage === p
                            ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/25'
                            : isDark
                              ? 'text-slate-400 hover:bg-slate-800 hover:text-white'
                              : 'text-slate-600 hover:bg-white hover:shadow-sm hover:text-blue-600'
                            }`}
                        >
                          {p}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${isDark
                      ? 'border-slate-700 text-slate-300 hover:bg-slate-800 disabled:opacity-50 disabled:hover:bg-transparent'
                      : 'border-slate-200 text-slate-600 hover:bg-white hover:shadow-sm disabled:opacity-50 disabled:hover:shadow-none'
                      }`}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </div>

      <SalaryModal
        isOpen={isSalaryModalOpen}
        onClose={() => setIsSalaryModalOpen(false)}
        employeeId={id}
        employeeName={employee?.name}
      />

      <DisburseLoanByEmployeeModal
        isOpen={isLoanModalOpen}
        onClose={() => setIsLoanModalOpen(false)}
        employeeId={id}
        employeeName={employee?.name}
        onSuccess={() => {
          // Optionally refetch employee data to update any loan displays
        }}
      />
    </div>
  );
}