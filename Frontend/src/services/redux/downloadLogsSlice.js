import { createSlice } from "@reduxjs/toolkit";

const initialValue = {
  isDownloadModalOpen: false,
  allEmployees: [],
  allProjects: [],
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
  },
});

export const {
  openDownloadLogsModal,
  closeDownloadLogsModal,
  setAllEmployees,
  setAllProjects,
} = downloadLogsSlice.actions;

export default downloadLogsSlice.reducer;
