import React from "react";
import { createRoot } from "react-dom/client";
import "@fontsource/nunito/latin-400.css";
import "@fontsource/nunito/latin-700.css";
import "@fontsource/nunito/vietnamese-400.css";
import "@fontsource/nunito/vietnamese-700.css";
import "@fontsource/lora/latin-500.css";
import "@fontsource/lora/vietnamese-500.css";
import R2Benchmark from "./R2Benchmark";
import "./r2.css";

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <R2Benchmark />
  </React.StrictMode>,
);
