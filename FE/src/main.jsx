import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { ConnectorsProvider } from "./lib/ConnectorsContext.jsx";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <ConnectorsProvider>
        <App />
      </ConnectorsProvider>
    </BrowserRouter>
  </React.StrictMode>
);
