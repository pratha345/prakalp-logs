import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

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


// Slice
const taskOverviewSlice = createSlice({
  name: "task_overview",
  initialState,
  reducers: {}
});

export default taskOverviewSlice.reducer;
