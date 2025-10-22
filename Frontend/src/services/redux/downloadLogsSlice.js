import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import axios from "axios";

const API = process.env.REACT_APP_API_BASE_URL;

const initialValue = {
  isDownloadModalOpen: false,
  allEmployees: [],
  allProjects: [],
  allProjectLogs: [],
};

export const downloadFetchAllProjectLogsResponse = createAsyncThunk(
  "employee_overview/fetchAllProjectLogsPerEmployee",
  async ({ from_date, to_date, employeeName }, { rejectWithValue }) => {
    try {
      const response = await axios.post(
        `${API}/employee_overview/fetchAllProjectLogsPerEmployee`,
        {
          from_date,
          to_date,
          employeeName,
        }
      );    

      console.warn("Logs fetch response:", response.data);

      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

const downloadLogsSlice = createSlice({
  name: "download_logs",
  initialState: initialValue,
  reducers: {
    openDownloadLogsModal: (state) => {
      state.isDownloadModalOpen = true;
    },
    closeDownloadLogsModal: (state) => {
      state.isDownloadModalOpen = false;
    },
    setAllEmployees: (state, action) => {
      state.allEmployees = action.payload;
    },
    setAllProjects: (state, action) => {
      state.allProjects = action.payload;
    },
    setAllProjectsLogs: (state, action) => {
      state.allProjectLogs = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(downloadFetchAllProjectLogsResponse.pending, (state) => {
        state.logsDataLoading = true;
        state.logsDataError = null;
      })
      .addCase(
        downloadFetchAllProjectLogsResponse.fulfilled,
        (state, action) => {
          state.logsDataLoading = false;
          state.allProjectLogs = action.payload.results;
        }
      )
      .addCase(
        downloadFetchAllProjectLogsResponse.rejected,
        (state, action) => {
          state.logsDataLoading = false;
          state.logsDataError = action.payload;
        }
      );
  },
});

export const {
  openDownloadLogsModal,
  closeDownloadLogsModal,
  setAllEmployees,
  setAllProjects,
  setAllProjectsLogs,
} = downloadLogsSlice.actions;

export default downloadLogsSlice.reducer;
