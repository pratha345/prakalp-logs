import { configureStore, combineReducers } from "@reduxjs/toolkit";
import { persistStore, persistReducer } from "redux-persist";
import storage from "redux-persist/lib/storage";

import addEmployeeReducer from "./AddEmployeeSlice";
import downloadLogsReducer from "./downloadLogsSlice";
import taskOverviewReducer from "./taskOverviewSlice";
import profileReducer from "./profileSlice";

const profilePersistConfig = {
  key: "profile",
  storage,
};

const persistedProfileReducer = persistReducer(
  profilePersistConfig,
  profileReducer
);

const rootReducer = combineReducers({
  addEmployee: addEmployeeReducer,
  downloadLogsReducer: downloadLogsReducer,
  task_overview: taskOverviewReducer,
  profile: persistedProfileReducer,
});

export const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
    }),
});

export const persistor = persistStore(store);
