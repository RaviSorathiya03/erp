import { apiClient } from './client';

export async function login(payload) {
  const res = await apiClient.post('/auth/login', payload);
  return res.data;
}

export async function signup(payload) {
  const res = await apiClient.post('/auth/signup', payload);
  return res.data;
}


