import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { ConnectorsProvider } from "./lib/ConnectorsContext.jsx";
import { DashboardSettingsProvider } from "./lib/DashboardSettingsContext.jsx";
import { AdminAuthProvider } from "./lib/AdminAuthContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AdminAuthProvider>
        <ConnectorsProvider>
          <DashboardSettingsProvider>
            <App />
          </DashboardSettingsProvider>
        </ConnectorsProvider>
      </AdminAuthProvider>
    </BrowserRouter>
  </React.StrictMode>
);
