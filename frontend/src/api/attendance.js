import { apiClient } from './client';

export async function fetchEmployeeAttendance(employeeId, fromDate = null, toDate = null) {
  const params = new URLSearchParams();
  if (fromDate) params.append('fromDate', fromDate);
  if (toDate) params.append('toDate', toDate);
  
  const queryString = params.toString();
  const url = `/employ/${employeeId}/attendance${queryString ? `?${queryString}` : ''}`;
  
  const res = await apiClient.get(url);
  return res.data.items || [];
}


