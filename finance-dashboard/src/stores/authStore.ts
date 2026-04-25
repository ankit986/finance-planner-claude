import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  email: string;
  name: string;
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
  clearError: () => void;
}

const HARDCODED_CREDENTIALS = {
  email: 'admin@finance.app',
  password: 'admin123',
  name: 'Admin',
};

/** Auth store — swap login() implementation to wire up a real API. */
export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: async (email: string, password: string) => {
        set({ isLoading: true, error: null });
        // Simulate network latency
        await new Promise((r) => setTimeout(r, 600));

        if (
          email === HARDCODED_CREDENTIALS.email &&
          password === HARDCODED_CREDENTIALS.password
        ) {
          set({
            user: { email, name: HARDCODED_CREDENTIALS.name },
            isAuthenticated: true,
            isLoading: false,
            error: null,
          });
        } else {
          set({
            isLoading: false,
            error: 'Invalid email or password.',
          });
        }
      },

      logout: () => {
        set({ user: null, isAuthenticated: false, error: null });
      },

      clearError: () => set({ error: null }),
    }),
    {
      name: 'finance-auth',
      partialize: (state) => ({
        user: state.user,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);
