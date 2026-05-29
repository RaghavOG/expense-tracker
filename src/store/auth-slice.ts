import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionUser } from '@/types/session';

export type AuthState = {
  user: SessionUser | null;
  status: 'idle' | 'loading' | 'authenticated' | 'unauthenticated';
};

const initialState: AuthState = {
  user: null,
  status: 'idle',
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setAuthLoading(state) {
      state.status = 'loading';
    },
    setUser(state, action: PayloadAction<SessionUser>) {
      state.user = action.payload;
      state.status = 'authenticated';
    },
    clearUser(state) {
      state.user = null;
      state.status = 'unauthenticated';
    },
    setAuthIdle(state) {
      if (!state.user) {
        state.status = 'idle';
      }
    },
  },
});

export const { setAuthLoading, setUser, clearUser, setAuthIdle } = authSlice.actions;
export const authReducer = authSlice.reducer;

export const selectAuthUser = (state: { auth: AuthState }) => state.auth.user;
export const selectAuthStatus = (state: { auth: AuthState }) => state.auth.status;
export const selectIsAuthenticated = (state: { auth: AuthState }) =>
  state.auth.status === 'authenticated' && state.auth.user !== null;
