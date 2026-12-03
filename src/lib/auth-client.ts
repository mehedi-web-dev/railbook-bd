import { adminClient } from 'better-auth/client/plugins';
import { createAuthClient } from 'better-auth/react';

const rawBaseUrl =
  process.env.NEXT_PUBLIC_SERVER_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  'http://localhost:5000';

const apiBaseUrl = rawBaseUrl.trim().replace(/\/+$/, '');

export const authClient = createAuthClient({
  baseURL: apiBaseUrl,
  basePath: '/api/auth',
  fetchOptions: {
    credentials: 'include',
  },
  plugins: [adminClient()],
});

export const {
  signUp,
  signIn,
  signOut,
  useSession,
  getSession,
  requestPasswordReset,
  resetPassword,
} = authClient;
