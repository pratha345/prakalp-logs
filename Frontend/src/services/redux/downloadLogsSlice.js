import { createSlice} from "@reduxjs/toolkit";

const API = process.env.REACT_APP_API_BASE_URL;

const initialValue = {
  isDownloadModalOpen: false,
  allEmployees: [],
  allProjects: [],
  allProjectLogs: [],
};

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
});

export const {
  openDownloadLogsModal,
  closeDownloadLogsModal,
  setAllEmployees,
  setAllProjects,
  setAllProjectsLogs,
} = downloadLogsSlice.actions;

export default downloadLogsSlice.reducer;
