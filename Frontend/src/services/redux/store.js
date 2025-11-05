import { configureStore } from "@reduxjs/toolkit";

import addEmployeeReducer from "./AddEmployeeSlice";
import downloadLogsReducer from "./downloadLogsSlice";
import taskOverviewReducer from "./taskOverviewSlice";

export const store = configureStore({
  reducer: {
    addEmployee: addEmployeeReducer,
    downloadLogsReducer: downloadLogsReducer,
    task_overview: taskOverviewReducer
  },
  // Use default middleware, which already includes thunk
  devTools: process.env.NODE_ENV !== "production",
});
