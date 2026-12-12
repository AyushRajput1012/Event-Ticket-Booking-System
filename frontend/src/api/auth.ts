import { apiClient } from '../lib/apiClient';
import type { Session } from '../types';

export async function login(credentials: { email: string; password: string }): Promise<Session> {
  const { data } = await apiClient.post<Session>('/auth/login', credentials);
  return data;
}

export async function register(input: { name: string; email: string; password: string }): Promise<Session> {
  const { data } = await apiClient.post<Session>('/auth/register', input);
  return data;
}
