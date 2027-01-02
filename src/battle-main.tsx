import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import StandaloneBattleApp from "./StandaloneBattleApp.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StandaloneBattleApp />
  </StrictMode>,
);
