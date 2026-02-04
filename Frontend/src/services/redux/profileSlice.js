import { createSlice } from "@reduxjs/toolkit";

const INITIAL_STATE = {
    Email: "",
    Location: "",
    Name: "",
    Nickname: "",
    Offices: "",
    Password: "",
    Type: "",
    accessdetails: "",
    disableemp: 0,
    id: 88,
    loginusinggmail: 0,
    projsorting: "",
    projsorting2: "",
    projsorting_pv: "",
};





const taskOverviewSlice = createSlice({
    name: "profile",
    initialState: INITIAL_STATE,
    reducers: {
        setProfileDetails: (state, action) => {
            state.profileDetails = action.payload
        }

    }
})



export const {
    setProfileDetails
} = taskOverviewSlice.actions;


export default taskOverviewSlice.reducer;