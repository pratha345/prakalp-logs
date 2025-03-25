import React from "react";
import RouteManager from "../src/routes/RouteManager";
import { GoogleOAuthProvider } from "@react-oauth/google";

function App() {
  return (
    <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
      <RouteManager />
    </GoogleOAuthProvider>
  );
}

export default App;
