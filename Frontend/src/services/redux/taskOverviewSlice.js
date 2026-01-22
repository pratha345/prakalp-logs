import { createSlice } from "@reduxjs/toolkit";

// Initial state
const initialState = {
  isArchiveView: false,
  selectedProjectSalesOrder: "",
  isAdmin: false,
  archiveProjectName: "",
  employeeTaskLastDate: ""
};

// Slice
const taskOverviewSlice = createSlice({
  name: "task_overview",
  initialState,
  reducers: {
    setIsArchiveView: (state, action) => {
      state.isArchiveView = action.payload;
      localStorage.setItem('isArchiveView', action.payload);
    },
    toggleArchiveView: (state) => {
      state.isArchiveView = !state.isArchiveView;
    },
    setSelectedProjectSalesOrder: (state, action) => {
      state.selectedProjectSalesOrder = action.payload;
    },
    setIsAdmin: (state, action) => {
      state.isAdmin = action.payload;
    },

    setArchiveProjectName: (state, action) => {
      state.archiveProjectName = action.payload;
    },
    setEmployeeTaskLastDate: (state, action) => {
      state.employeeTaskLastDate = action.payload;
    }
  },
});

export const { setIsArchiveView, toggleArchiveView, setSelectedProjectSalesOrder, setArchiveProjectName, setIsAdmin, setEmployeeTaskLastDate } = taskOverviewSlice.actions;

export default taskOverviewSlice.reducer;
