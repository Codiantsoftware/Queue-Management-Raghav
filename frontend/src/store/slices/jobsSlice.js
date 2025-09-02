import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import * as jobsAPI from '../../services/api';

// Async thunks
export const createJob = createAsyncThunk(
  'jobs/createJob',
  async (jobData, { rejectWithValue }) => {
    try {
      const response = await jobsAPI.createJob(jobData);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchJobsByBrand = createAsyncThunk(
  'jobs/fetchJobsByBrand',
  async (brand, { rejectWithValue }) => {
    try {
      const response = await jobsAPI.getJobsByBrand(brand);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const cancelJob = createAsyncThunk(
  'jobs/cancelJob',
  async ({ type, jobId }, { rejectWithValue }) => {
    try {
      await jobsAPI.cancelJob(type, jobId);
      return { type, jobId };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const retryJob = createAsyncThunk(
  'jobs/retryJob',
  async ({ type, jobId }, { rejectWithValue }) => {
    try {
      await jobsAPI.retryJob(type, jobId);
      return { type, jobId };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const pauseJob = createAsyncThunk(
  'jobs/pauseJob',
  async ({ type, jobId }, { rejectWithValue }) => {
    try {
      await jobsAPI.pauseJob(type, jobId);
      return { type, jobId };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const playJob = createAsyncThunk(
  'jobs/playJob',
  async ({ type, jobId }, { rejectWithValue }) => {
    try {
      await jobsAPI.playJob(type, jobId);
      return { type, jobId };
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const initialState = {
  jobs: {},
  jobsByBrand: {},
  loading: false,
  error: null,
  sseConnection: null,
};

const jobsSlice = createSlice({
  name: 'jobs',
  initialState,
  reducers: {
    // SSE event handlers
    updateJobFromSSE: (state, action) => {
      const jobUpdate = action.payload;
      const jobId = jobUpdate.id;
      
      // Update job in jobs object
      if (state.jobs[jobId]) {
        state.jobs[jobId] = { ...state.jobs[jobId], ...jobUpdate };
      } else {
        state.jobs[jobId] = jobUpdate;
      }
      
      // Update job in brand-specific list
      const brand = jobUpdate.brand;
      if (brand) {
        if (!state.jobsByBrand[brand]) {
          state.jobsByBrand[brand] = [];
        }
        
        const existingIndex = state.jobsByBrand[brand].findIndex(job => job.id === jobId);
        if (existingIndex >= 0) {
          state.jobsByBrand[brand][existingIndex] = { ...state.jobsByBrand[brand][existingIndex], ...jobUpdate };
        } else {
          state.jobsByBrand[brand].unshift(jobUpdate);
        }
        
        // Sort by creation time (newest first)
        state.jobsByBrand[brand].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      }
    },
    
    sseConnected: (state, action) => {
      state.sseConnection = action.payload;
    },
    
    sseDisconnected: (state) => {
      state.sseConnection = null;
    },
    
    clearError: (state) => {
      state.error = null;
    },
  },
  
  extraReducers: (builder) => {
    builder
      // Create job
      .addCase(createJob.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createJob.fulfilled, (state, action) => {
        state.loading = false;
        const job = action.payload;
        state.jobs[job.jobId] = {
          id: job.jobId,
          type: job.type,
          brand: job.brand,
          status: job.status,
          createdAt: job.createdAt,
          progress: 0,
        };
      })
      .addCase(createJob.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Fetch jobs by brand
      .addCase(fetchJobsByBrand.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchJobsByBrand.fulfilled, (state, action) => {
        state.loading = false;
        const jobs = action.payload;
        const brand = action.meta.arg;
        
        state.jobsByBrand[brand] = jobs;
        jobs.forEach(job => {
          state.jobs[job.id] = job;
        });
      })
      .addCase(fetchJobsByBrand.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      
      // Cancel job
      .addCase(cancelJob.fulfilled, (state, action) => {
        const { jobId } = action.payload;
        if (state.jobs[jobId]) {
          state.jobs[jobId].status = 'cancelled';
        }
      })
      
      // Retry job
      .addCase(retryJob.fulfilled, (state, action) => {
        const { jobId } = action.payload;
        if (state.jobs[jobId]) {
          state.jobs[jobId].status = 'waiting';
          state.jobs[jobId].progress = 0;
        }
      })
      
      // Pause job
      .addCase(pauseJob.fulfilled, (state, action) => {
        const { jobId } = action.payload;
        if (state.jobs[jobId]) {
          state.jobs[jobId].status = 'paused';
        }
      })
      
      // Play/Resume job
      .addCase(playJob.fulfilled, (state, action) => {
        const { jobId } = action.payload;
        if (state.jobs[jobId]) {
          state.jobs[jobId].status = 'active';
        }
      });
  },
});

export const {
  updateJobFromSSE,
  sseConnected,
  sseDisconnected,
  clearError,
} = jobsSlice.actions;

export default jobsSlice.reducer;
