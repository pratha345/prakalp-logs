import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";

import addEmployeeReducer from "./AddEmployeeSlice";
import downloadLogsReducer from "./downloadLogsSlice";
import taskOverviewReducer from "./taskOverviewSlice";

const rootReducer = combineReducers({
  addEmployee: addEmployeeReducer,
  downloadLogsReducer: downloadLogsReducer,
  task_overview: taskOverviewReducer,
});

const persistConfig = {
  key: "root",
  storage,
  whitelist: ["task_overview"], 
};

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false, // redux-persist needs this
    }),
});

export const persistor = persistStore(store);
