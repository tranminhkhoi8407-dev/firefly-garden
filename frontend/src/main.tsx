import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/vietnamese-400.css";
import "@fontsource/nunito/latin-600.css";
import "@fontsource/nunito/vietnamese-600.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/vietnamese-700.css";
import "@fontsource/nunito/latin-800.css";
import "@fontsource/nunito/vietnamese-800.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import "@fontsource/lora/latin-500-italic.css";
import "@fontsource/lora/vietnamese-500-italic.css";
import App from "./App";
import "./style.css";
import "./r3.css";
import "./storybook.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
