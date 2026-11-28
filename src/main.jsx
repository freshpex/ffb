import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { Provider } from "react-redux";
import { MotionConfig } from "framer-motion";
import App from "./App";
import store from "./redux/store";
import { AuthContextProvider } from "./components/AuthPage/AuthContext";
import { DarkModeProvider } from "./context/DarkModeContext";
import "./css/tailwind.css";
import "./css/darkmode.css";
import "./css/animations.css";
import "./css/experience.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Provider store={store}>
      <BrowserRouter>
        <AuthContextProvider>
          <DarkModeProvider>
            <MotionConfig reducedMotion="user">
              <App />
            </MotionConfig>
          </DarkModeProvider>
        </AuthContextProvider>
      </BrowserRouter>
    </Provider>
  </React.StrictMode>,
);
