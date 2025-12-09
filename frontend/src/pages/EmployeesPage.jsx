import React, { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { fetchEmployees } from '../api/employees';
import { useTheme } from '../context/ThemeContext';

export function EmployeesPage() {
  const navigate = useNavigate();
  const { theme } = useTheme();
  const isDark = theme === 'dark';
  const { data, isLoading, isError, error } = useQuery({
    queryKey: ['employees'],
    queryFn: fetchEmployees,
  });

  // State for search input
  const [searchQuery, setSearchQuery] = useState('');

  // Support both shapes: array (legacy) or { items, count }
  // Implement Search Filtering AND Sorting
  const employees = useMemo(() => {
    let list = Array.isArray(data) ? data : (data?.items || []);

    // 1. Filter Logic
    if (searchQuery.trim()) {
      const lowerQuery = searchQuery.toLowerCase();
      list = list.filter((emp) => {
        const matchesName = emp.name?.toLowerCase().includes(lowerQuery);
        const matchesCode = String(emp.emp_code || '').toLowerCase().includes(lowerQuery);
        return matchesName || matchesCode;
      });
    }

    // 2. Sort Logic
    return [...list].sort((a, b) => {
      const codeA = String(a.emp_code || '');
      const codeB = String(b.emp_code || '');
      return codeA.localeCompare(codeB, undefined, { numeric: true, sensitivity: 'base' });
    });
  }, [data, searchQuery]);

  // Loading State UI
  if (isLoading) {
    return (
      <div className={`min-h-screen transition-colors duration-500 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
          <div className="flex justify-between items-end mb-8">
            <div className={`h-10 w-48 rounded-lg animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
            <div className={`h-10 w-32 rounded-lg animate-pulse hidden sm:block ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
          </div>
          <div className={`rounded-3xl border p-1 ${isDark ? 'border-slate-800 bg-slate-900/50' : 'border-slate-200 bg-white/50'}`}>
            <div className="space-y-4 p-6">
              {[...Array(6)].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className={`h-12 w-12 rounded-full animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                  <div className="flex-1 space-y-2">
                    <div className={`h-4 w-1/4 rounded animate-pulse ${isDark ? 'bg-slate-800' : 'bg-slate-200'}`} />
                    <div className={`h-3 w-1/3 rounded animate-pulse ${isDark ? 'bg-slate-800/60' : 'bg-slate-200/80'}`} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error State UI
  if (isError) {
    return (
      <div className={`min-h-screen flex items-center justify-center p-4 ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
        <div className={`max-w-md w-full rounded-2xl border p-6 text-center shadow-xl ${isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
          }`}>
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-100 dark:bg-red-900/30 mb-4">
            <svg className="h-6 w-6 text-red-600 dark:text-red-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
          </div>
          <h3 className={`text-lg font-medium mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>Failed to load employees</h3>
          <p className={`text-sm mb-6 ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>{error?.message || 'Unknown error occurred'}</p>
          <button onClick={() => window.location.reload()} className="px-4 py-2 bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen z-50 transition-colors duration-500 relative ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>

      {/* Background Ambient Effects */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className={`absolute inset-0 opacity-[0.03] ${isDark
          ? 'bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] bg-[size:24px_24px]'
          : 'bg-[linear-gradient(to_right,#00000012_1px,transparent_1px),linear-gradient(to_bottom,#00000012_1px,transparent_1px)] bg-[size:24px_24px]'
          }`} />
        <div className={`absolute top-0 right-0 w-[600px] h-[600px] rounded-full blur-[120px] opacity-20 mix-blend-screen ${isDark ? 'bg-blue-600/30' : 'bg-blue-400/30'}`} />
        <div className={`absolute bottom-0 left-0 w-[500px] h-[500px] rounded-full blur-[100px] opacity-20 mix-blend-screen ${isDark ? 'bg-emerald-600/30' : 'bg-emerald-400/30'}`} />
      </div>

      <div className="max-w-7xl mx-auto px-2 sm:px-4 lg:px-6 py-8 relative">

        {/* Header Section */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 gap-6">
          <div>
            <h1 className={`text-3xl font-bold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-slate-900'}`}>
              Employees
            </h1>
            <p className={`text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Manage your team and view attendance records
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">

            {/* Search Input */}
            <div className="relative group w-full sm:w-64">
              <div className={`absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none transition-colors ${isDark ? 'text-slate-500 group-focus-within:text-blue-400' : 'text-slate-400 group-focus-within:text-blue-500'}`}>
                <svg className="h-4 w-4" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
                </svg>
              </div>
              <input
                type="text"
                placeholder="Search by name or ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className={`pl-10 pr-4 py-2.5 w-full rounded-xl border text-sm outline-none transition-all shadow-sm ${isDark
                  ? 'bg-slate-900/60 border-slate-700/60 text-slate-200 focus:border-blue-500/50 focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-600'
                  : 'bg-white border-slate-200 text-slate-700 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 placeholder:text-slate-400'
                  }`}
              />
            </div>

            {/* Manage Salary Button */}
            <button
              onClick={() => navigate('/salary')}
              className={`hidden md:flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-lg hover:-translate-y-0.5 active:translate-y-0 ${isDark
                ? 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-purple-500/20 hover:shadow-purple-500/30'
                : 'bg-gradient-to-r from-purple-600 to-purple-500 text-white shadow-purple-500/30 hover:shadow-purple-500/40'
                }`}
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" viewBox="0 0 20 20" fill="currentColor">
                <path d="M8.433 7.418c.155-.103.346-.196.567-.267v1.698a2.305 2.305 0 01-.567-.267C8.07 8.34 8 8.114 8 8c0-.114.07-.34.433-.582zM11 12.849v-1.698c.22.071.412.164.567.267.364.243.433.468.433.582 0 .114-.07.34-.433.582a2.305 2.305 0 01-.567.267z" />
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-13a1 1 0 10-2 0v.092a4.535 4.535 0 00-1.676.662C6.602 6.234 6 7.009 6 8c0 .99.602 1.765 1.324 2.246.48.32 1.054.545 1.676.662v1.941c-.391-.127-.68-.312-.843-.504a1 1 0 10-1.51 1.31c.562.649 1.413 1.076 2.353 1.253V15a1 1 0 102 0v-.092a4.535 4.535 0 001.676-.662C13.398 13.766 14 12.991 14 12c0-.99-.602-1.765-1.324-2.246A4.535 4.535 0 0011 9.092V7.151c.391.127.68.312.843.504a1 1 0 101.511-1.31c-.563-.649-1.413-1.076-2.354-1.253V5z" clipRule="evenodd" />
              </svg>
              <span>Manage Salary</span>
            </button>
          </div>
        </div>

        {/* Glass Table Container */}
        <div
          className={`rounded-3xl border backdrop-blur-xl shadow-2xl overflow-hidden transition-all duration-300 ${isDark
            ? 'border-slate-800/60 bg-slate-900/40 shadow-black/20'
            : 'border-white/60 bg-white/60 shadow-xl shadow-slate-200/50'
            }`}
        >
          {/* Table Header Row (Custom Implementation) */}
          <div className={`hidden md:grid grid-cols-12 gap-4 px-6 py-4 border-b text-xs font-semibold uppercase tracking-wider ${isDark ? 'border-slate-800 text-slate-400 bg-slate-900/40' : 'border-slate-100 text-slate-500 bg-slate-50/50'
            }`}>
            <div className="col-span-2">Employee ID</div>
            <div className="col-span-3">Name & Contact</div>
            <div className="col-span-2">Position</div>
            <div className="col-span-3">Last Attendance</div>
            <div className="col-span-2 text-right">Status</div>
          </div>

          <div className="overflow-x-auto">
            {/* List Body */}
            <div className="min-w-[800px] md:min-w-0 divide-y divide-slate-200/50 dark:divide-slate-800/50">
              {employees?.map((emp, idx) => (
                <div
                  key={emp.id}
                  onClick={() => navigate(`/employees/${emp.id}`)}
                  className={`group grid grid-cols-12 gap-4 px-6 py-4 items-center transition-all duration-200 cursor-pointer hover:scale-[1.002] ${isDark
                    ? 'hover:bg-slate-800/30'
                    : 'hover:bg-white hover:shadow-sm'
                    }`}
                  style={{ animationDelay: `${idx * 50}ms` }}
                >
                  {/* Employee ID */}
                  <div className="col-span-2 flex items-center gap-3">
                    <div className={`h-10 w-10 rounded-xl flex items-center justify-center text-xs font-mono font-bold transition-transform group-hover:scale-110 ${isDark ? 'bg-slate-800 text-slate-300' : 'bg-slate-100 text-slate-600'
                      }`}>
                      {emp.emp_code?.slice(-2) || '##'}
                    </div>
                    <span className={`font-mono text-sm font-medium ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                      {emp.emp_code || '-'}
                    </span>
                  </div>

                  {/* Name & Contact */}
                  <div className="col-span-3">
                    <div className={`text-sm font-semibold mb-0.5 ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                      {emp.name}
                    </div>
                    <div className={`text-xs ${isDark ? 'text-slate-500' : 'text-slate-500'}`}>
                      {emp.email || emp.phone || 'No contact info'}
                    </div>
                  </div>

                  {/* Position */}
                  <div className="col-span-2">
                    <span className={`inline-flex px-2 py-1 rounded-md text-xs font-medium ${isDark ? 'bg-blue-500/10 text-blue-300' : 'bg-blue-50 text-blue-700'
                      }`}>
                      {emp.position || 'Employee'}
                    </span>
                  </div>

                  {/* Attendance */}
                  <div className="col-span-3">
                    {emp.last_attendance ? (
                      <div className="flex flex-col gap-1">
                        <div className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                          {new Date(emp.last_attendance.date + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                        </div>
                        <div className="flex gap-2 text-[10px] font-mono uppercase tracking-wide">
                          {emp.last_attendance.in_time && <span className="text-emerald-500">IN {emp.last_attendance.in_time}</span>}
                          {emp.last_attendance.out_time && <span className="text-slate-400">OUT {emp.last_attendance.out_time}</span>}
                        </div>
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400 italic">No records found</span>
                    )}
                  </div>

                  {/* Status & Action */}
                  <div className="col-span-2 flex items-center justify-end gap-4">
                    <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${emp.is_active
                      ? isDark
                        ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                      : isDark
                        ? 'bg-slate-800 border-slate-700 text-slate-400'
                        : 'bg-slate-100 border-slate-200 text-slate-500'
                      }`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${emp.is_active ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
                      {emp.is_active ? 'Active' : 'Inactive'}
                    </div>

                    {/* Chevron Arrow (Visible on Hover) */}
                    <svg className={`w-5 h-5 transition-all opacity-0 -translate-x-2 group-hover:opacity-100 group-hover:translate-x-0 ${isDark ? 'text-slate-500' : 'text-slate-400'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </div>

                </div>
              ))}

              {/* Empty State */}
              {(!employees || employees.length === 0) && (
                <div className="py-20 text-center flex flex-col items-center justify-center">
                  <div className={`w-20 h-20 mb-4 rounded-3xl flex items-center justify-center ${isDark ? 'bg-slate-800/50' : 'bg-slate-100'}`}>
                    <svg className={`w-10 h-10 ${isDark ? 'text-slate-600' : 'text-slate-400'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                    </svg>
                  </div>
                  <h3 className={`text-lg font-medium ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    {searchQuery ? 'No employees found' : 'No employees yet'}
                  </h3>
                  <p className={`text-sm mt-1 max-w-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>
                    {searchQuery
                      ? `We couldn't find any employees matching "${searchQuery}"`
                      : 'Get started by syncing attendance data or adding new employees.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}