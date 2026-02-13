import { createSlice } from "@reduxjs/toolkit";

// Initial state
const initialState = {
  isArchiveView: false,
  selectedProjectSalesOrder: "",
  isAdmin: false,
  archiveProjectName: "",
  employeeTaskLastDate: "",
  taskFilterDetails: [
    { name: "approved", value: "1", check: false },
    { name: "complete", value: "1", check: false },
    { name: "incomplete", value: "2", check: true }
  ],
  editAssignTask: false,
  searchProjectName: ""
};

// Slice
const taskOverviewSlice = createSlice({
  name: "task_overview",
  initialState,
  reducers: {
    setIsArchiveView: (state, action) => {
      state.isArchiveView = action.payload;
      localStorage.setItem("isArchiveView", action.payload);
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
    },

    setCheckTaskDetailsFilter: (state, action) => {
      const index = action.payload;
      state.taskFilterDetails[index].check =
        !state.taskFilterDetails[index].check;
    },

    setTaskDetailsFilters: (state, action) => {
      state.taskFilterDetails = action.payload;
    },

    setEditAssignTask: (state, action) => {
      state.editAssignTask = action.payload;
    },

    setSearchProjectName: (state, action) => {
      state.searchProjectName = action.payload;
    },

    resetTaskOverviewState: () => ({
      isArchiveView: false,
      selectedProjectSalesOrder: "",
      isAdmin: false,
      archiveProjectName: "",
      employeeTaskLastDate: "",
      taskFilterDetails: [
        { name: "approved", value: "1", check: false },
        { name: "complete", value: "1", check: false },
        { name: "incomplete", value: "2", check: true }
      ],
      editAssignTask: false,
      searchProjectName: ""
    })

  },
});

export const {
  setIsArchiveView,
  toggleArchiveView,
  setSelectedProjectSalesOrder,
  setArchiveProjectName,
  setIsAdmin,
  setEmployeeTaskLastDate,
  setCheckTaskDetailsFilter,
  setTaskDetailsFilters,
  setEditAssignTask,
  setSearchProjectName,
  resetTaskOverviewState   // 👈 export it
} = taskOverviewSlice.actions;

export default taskOverviewSlice.reducer;
