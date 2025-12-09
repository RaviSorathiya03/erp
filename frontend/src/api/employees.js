import { apiClient } from './client';

export async function fetchEmployees() {
  const res = await apiClient.get('/employ');
  return res.data.items || [];
}


