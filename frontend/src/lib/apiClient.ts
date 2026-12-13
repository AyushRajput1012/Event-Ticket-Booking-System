/**
 * Pre-configured axios instance for the backend API.
 * - attaches the JWT from the stored session
 * - notifies the app when the API says the session is no longer valid (401)
 */
import axios, { AxiosError } from 'axios';
import { loadSession } from './session';

export const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '/api',
  headers: { 'Content-Type': 'application/json' },
});

let onUnauthorized: (() => void) | null = null;

/** Registers a callback (the AuthProvider's logout) for expired/invalid tokens. */
export function setUnauthorizedHandler(handler: (() => void) | null): void {
  onUnauthorized = handler;
}

apiClient.interceptors.request.use((config) => {
  const session = loadSession();
  if (session?.token) config.headers.Authorization = `Bearer ${session.token}`;
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const isAuthCall = error.config?.url?.startsWith('/auth/');
    if (error.response?.status === 401 && !isAuthCall) onUnauthorized?.();
    return Promise.reject(error);
  },
);

/** Extracts a human-readable message from an API error. */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    const apiMessage = (error.response?.data as { error?: { message?: string } } | undefined)?.error?.message;
    if (apiMessage) return apiMessage;
    if (!error.response) return 'Cannot reach the server. Is the API running?';
  }
  return fallback;
}
