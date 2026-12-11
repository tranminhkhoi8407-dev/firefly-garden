import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/vietnamese-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/vietnamese-700.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import VoiceStudio from "./VoiceStudio";
import "./voice-studio.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode><VoiceStudio /></React.StrictMode>,
);
