import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";
import createMigrate from "redux-persist/lib/createMigrate";

import addEmployeeReducer from "./AddEmployeeSlice";
import downloadLogsReducer from "./downloadLogsSlice";
import taskOverviewReducer from "./taskOverviewSlice";
import profileReducer from "./profileSlice";

const migrations = {
  0: (state) => {
    return undefined;
  },
  1: (state) => {
    // Add taskFilterDetails to existing persisted state
    return {
      ...state,
      task_overview: {
        ...state.task_overview,
        taskFilterDetails: [
          { name: "approved", value: "1", check: false },
          { name: "complete", value: "1", check: false },
          { name: "incomplete", value: "2", check: false }
        ]
      }
    };
  },
  2: (state) => {
    return {
      ...state,
      task_overview: {
        ...state.task_overview,
        editAssignTask: false
      }
    }
  }
};



const rootReducer = combineReducers({
  addEmployee: addEmployeeReducer,
  downloadLogsReducer: downloadLogsReducer,
  task_overview: taskOverviewReducer,
  profile: profileReducer
});

const persistConfig = {
  key: "root",
  storage,

}

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // redux-persist needs this
    }),
});

export const persistor = persistStore(store);
