import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { exportToExcel } from "../../utils/excelUtil";
import axios from "axios";

const API = process.env.REACT_APP_API_BASE_URL;

// Initial state
const initialState = {
  allEmployees: [],
  allProjects: [],
  employeeLogsDataToDownload: [],
  employeesLoading: false,
  projectsLoading: false,
  employeesError: null,
  projectsError: null,
  logsDataLoading: false,
  logsDataError: false,
  logsData: [],
};

// Async thunks
export const fetchEmployees = createAsyncThunk(
  "task_overview/fetchEmployees",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API}/getAllEmployees`);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchProjectsNames = createAsyncThunk(
  "task_overview/fetchProjects",
  async (_, { rejectWithValue }) => {
    try {
      const response = await axios.get(`${API}/getProjectNames`);

      console.log("response data", response.data);
      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

export const fetchLogsDataToDownload = createAsyncThunk(
  "task_overview/logsData",
  async (
    { from_date, to_date, employeeName, projectName },
    { rejectWithValue }
  ) => {
    try {
      const response = await axios.get(`${API}/getLogsData`, {
        params: {
          from_date,
          to_date,
          employeeName,
          projectName,
        },
      });

      return response.data;
    } catch (error) {
      return rejectWithValue(error.response?.data || error.message);
    }
  }
);

// Slice
const taskOverviewSlice = createSlice({
  name: "task_overview",
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    // Employees
    builder
      .addCase(fetchEmployees.pending, (state) => {
        state.employeesLoading = true;
        state.employeesError = null;
      })
      .addCase(fetchEmployees.fulfilled, (state, action) => {
        state.employeesLoading = false;
        state.allEmployees = action.payload;
      })
      .addCase(fetchEmployees.rejected, (state, action) => {
        state.employeesLoading = false;
        state.employeesError = action.payload;
      });

    // Projects
    builder
      .addCase(fetchProjectsNames.pending, (state) => {
        state.projectsLoading = true;
        state.projectsError = null;
      })
      .addCase(fetchProjectsNames.fulfilled, (state, action) => {
        state.projectsLoading = false;
        state.allProjects = action.payload;
      })
      .addCase(fetchProjectsNames.rejected, (state, action) => {
        state.projectsLoading = false;
        state.projectsError = action.payload;
      });

    //logs
    builder
      .addCase(fetchLogsDataToDownload.pending, (state) => {
        state.logsDataLoading = true;
        state.logsDataError = null;
      })
      .addCase(fetchLogsDataToDownload.fulfilled, (state, action) => {
        state.logsDataLoading = false;
        state.employeeLogsDataToDownload = action.payload.data;
      })
      .addCase(fetchLogsDataToDownload.rejected, (state, action) => {
        state.logsDataLoading = false;
        state.logsDataError = action.payload;
      });
  },
});

export default taskOverviewSlice.reducer;
