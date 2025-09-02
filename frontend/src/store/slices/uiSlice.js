import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  isConnected: false,
  connectionStatus: 'disconnected', // 'connecting', 'connected', 'disconnected', 'error'
  notifications: [],
  loading: {
    createJob: false,
    cancelJob: {},
    pauseJob: {},
    playJob: {},
    retryJob: {},
  },
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setConnectionStatus: (state, action) => {
      state.connectionStatus = action.payload;
      state.isConnected = action.payload === 'connected';
    },
    addNotification: (state, action) => {
      state.notifications.push({
        id: Date.now(),
        timestamp: new Date().toISOString(),
        ...action.payload,
      });
    },
    removeNotification: (state, action) => {
      state.notifications = state.notifications.filter(
        (notification) => notification.id !== action.payload
      );
    },
    setLoading: (state, action) => {
      const { key, value, jobId } = action.payload;
      if (jobId) {
        state.loading[key] = state.loading[key] || {};
        state.loading[key][jobId] = value;
      } else {
        state.loading[key] = value;
      }
    },
  },
});

export const {
  setConnectionStatus,
  addNotification,
  removeNotification,
  setLoading,
} = uiSlice.actions;

export default uiSlice.reducer;
