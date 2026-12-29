import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
// Tidak ada import CSS global di sini: setiap komponen membawa
// *.module.css-nya masing-masing dan mengimpornya sendiri.

const rootElement = document.getElementById("root");

if (!rootElement) {
  throw new Error("Elemen #root tidak ditemukan di index.html");
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
