import React from 'react';
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Outlet,
  Link,
  useNavigate,
  useLocation,
} from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import LoginPage from '../pages/LoginPage';
import SignupPage from '../pages/SignupPage';
import { EmployeesPage } from '../pages/EmployeesPage';
import { EmployeeAttendancePage } from '../pages/EmployeeAttendancePage';
import { SalaryPage } from '../pages/SalaryPage';

function PrivateLayout() {
  const { isAuthenticated, loading, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const isDark = theme === 'dark';

  if (loading) {
    return (
      <div
        className={`min-h-screen flex items-center justify-center ${isDark
          ? 'bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900'
          : 'bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100'
          } text-slate-50`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="h-12 w-12 rounded-xl bg-gradient-to-tr from-blue-500 to-emerald-400 animate-pulse shadow-lg shadow-blue-500/40" />
          <div
            className={`animate-pulse text-sm tracking-wide ${isDark ? 'text-slate-400' : 'text-slate-600'
              }`}
          >
            Checking session...
          </div>
        </div>
      </div>
    );
  }
  if (!isAuthenticated) return <Navigate to="/login" replace />;

  const handleLogout = () => {
    logout();
    navigate('/login', { replace: true });
  };

  const isActive = (path) => location.pathname.startsWith(path);

  const getNavLinkClass = (path) => `px-4 py-2 text-xs font-medium rounded-lg transition-all ${isActive(path)
    ? isDark
      ? 'bg-slate-800 text-white shadow-lg shadow-slate-900/20'
      : 'bg-white text-slate-900 shadow-sm'
    : isDark
      ? 'text-slate-400 hover:text-white hover:bg-slate-800/60'
      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
    }`;

  return (
    <div
      className={`min-h-screen z-10 flex flex-col transition-colors duration-200 ${isDark
        ? 'bg-gradient-to-br from-slate-900 via-slate-950 to-slate-900 text-slate-50'
        : 'bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 text-slate-900'
        }`}
    >
      <header
        className={`border-b backdrop-blur-xl sticky top-0 z-10 shadow-lg transition-colors duration-200 ${isDark
          ? 'border-slate-800/80 bg-slate-900/80 shadow-slate-900/50'
          : 'border-slate-200/80 bg-white/80 shadow-slate-200/50'
          }`}
      >
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/employees" className="flex items-center gap-3 group">
              <div className="h-10 w-10 rounded-xl bg-gradient-to-tr from-blue-500 to-emerald-400 flex items-center justify-center shadow-lg shadow-blue-500/40 group-hover:shadow-blue-500/60 transition-all">
                <span className="text-sm font-bold tracking-tight text-white">EA</span>
              </div>
              <div>
                <div className="font-bold text-sm tracking-tight bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
                  Employee Attendance
                </div>
                <div
                  className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}
                >
                  Management System
                </div>
              </div>
            </Link>
            <nav className="ml-8 flex items-center gap-1">
              <Link
                to="/employees"
                className={getNavLinkClass('/employees')}
              >
                Employees
              </Link>
              <Link
                to="/salary"
                className={getNavLinkClass('/salary')}
              >
                Salary
              </Link>
            </nav>
          </div>
          <div className="flex items-center gap-3">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className={`p-2 rounded-lg border transition-all ${isDark
                ? 'border-slate-700/70 hover:border-slate-600 bg-slate-800/60 hover:bg-slate-700/60 text-slate-300'
                : 'border-slate-300 hover:border-slate-400 bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              aria-label="Toggle theme"
            >
              {isDark ? (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
                  />
                </svg>
              ) : (
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
                  />
                </svg>
              )}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className={`text-xs px-4 py-2 rounded-lg border transition-all ${isDark
                ? 'border-slate-700/70 hover:border-red-500/50 bg-slate-900/60 hover:bg-red-950/20 text-slate-300 hover:text-red-300'
                : 'border-slate-300 hover:border-red-400 bg-white hover:bg-red-50 text-slate-700 hover:text-red-600'
                }`}
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />

        <Route element={<PrivateLayout />}>
          <Route path="/" element={<Navigate to="/employees" replace />} />
          <Route path="/employees" element={<EmployeesPage />} />
          <Route path="/employees/:id" element={<EmployeeAttendancePage />} />
          <Route path="/salary" element={<SalaryPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/employees" replace />} />
      </Routes>
    </BrowserRouter>
  );
}