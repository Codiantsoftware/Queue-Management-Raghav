import { configureStore } from '@reduxjs/toolkit';
import jobsReducer from './slices/jobsSlice';
import brandReducer from './slices/brandSlice';
import uiReducer from './slices/uiSlice';

export const store = configureStore({
  reducer: {
    jobs: jobsReducer,
    brand: brandReducer,
    ui: uiReducer,
  },
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: ['jobs/sseConnected', 'jobs/sseDisconnected'],
      },
    }),
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
