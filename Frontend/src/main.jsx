import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App.jsx";
import "./index.css";
import { BrowserRouter } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthProvider.jsx";

ReactDOM.createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <AuthProvider>
      <div className="bg-paper text-ink dark:bg-espresso dark:text-[#F4EFE8]">
        <App />
      </div>
    </AuthProvider>
  </BrowserRouter>
);
