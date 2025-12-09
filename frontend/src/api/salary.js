import axios from 'axios';

const apiClient = axios.create({
  baseURL: 'http://localhost:3007/api/employ',
  timeout: 15000,
});

const BASE = '/salary';

/**
 * Fetch salary records (optionally filtered)
 * Returns a Promise that resolves to the array of salary records.
 */
export const fetchSalaryRecords = async (month, year) => {
  const params = {};
  if (month) params.month = month;
  if (year) params.year = year;
  const res = await apiClient.get(`${BASE}`, { params });
  return res.data;
};

/**
 * Initialize salary rates for a month
 */
export const initSalaryRates = async (month, year, defaultRate, created_by = null, opts = {}) => {
  const payload = {
    month,
    year,
    default_rate: defaultRate,
    created_by,
    overtime_rate_multiplier: opts.overtime_rate_multiplier,
    late_penalty_per_minute: opts.late_penalty_per_minute,
    grace_period_minutes: opts.grace_period_minutes,
  };
  const res = await apiClient.post(`${BASE}/init`, payload);
  return res.data;
};

export const calculateSalary = async (month, year, opts = {}) => {
  const payload = {
    month,
    year,
    overtime_rate_multiplier: opts.overtime_rate_multiplier,
    late_penalty_per_minute: opts.late_penalty_per_minute,
    grace_period_minutes: opts.grace_period_minutes,
  };
  const res = await apiClient.post(`${BASE}/calculate`, payload);
  return res.data;
};

/** Calculate single employee salary (calls backend /salary/:id/calculate) */
export const calculateEmployeeSalary = async (employeeId, month, year) => {
  const res = await apiClient.post(`${BASE}/${employeeId}/calculate`, { month, year });
  return res.data;
};

// Update salary details (manual override)
export const updateSalaryDetails = async (id, data) => {
  const res = await apiClient.patch(`${BASE}/${id}/details`, data);
  return res.data;
};

// Grant loan on a salary record
export const grantLoan = async (salaryId, amount, note = '') => {
  const res = await apiClient.post(`${BASE}/${salaryId}/grant-loan`, { amount, note });
  return res.data;
};

/**
 * Fetch loan transactions for a specific employee
 */
export const fetchLoanTransactions = async (employeeId) => {
  const res = await apiClient.get(`/loan-transactions/${employeeId}`);
  return res.data;
};

/**
 * Fetch all loan transactions (optionally filtered by month/year)
 */
export const fetchAllLoanTransactions = async (month, year, limit = 50) => {
  const params = { limit };
  if (month) params.month = month;
  if (year) params.year = year;
  const res = await apiClient.get(`/loan-transactions`, { params });
  return res.data;
};

/**
 * Grant loan directly to employee (without requiring salary record)
 */
export const grantLoanToEmployee = async (employeeId, amount, note = '') => {
  const res = await apiClient.post(`/employee/${employeeId}/grant-loan`, { amount, note });
  return res.data;
};

export default apiClient;