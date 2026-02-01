import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Remove initial loader once React mounts
const loader = document.getElementById("initial-loader");
if (loader) loader.remove();

// Clear old service workers on first load to ensure fresh start
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) => {
    registrations.forEach((registration) => {
      // Check if it's the old manual sw.js
      if (registration.active?.scriptURL.includes('/sw.js')) {
        registration.unregister().then(() => {
          console.log('[PWA] Old service worker unregistered');
          // Clear all caches
          caches.keys().then((cacheNames) => {
            cacheNames.forEach((cacheName) => {
              if (cacheName.includes('bilanclair')) {
                caches.delete(cacheName);
                console.log('[PWA] Old cache cleared:', cacheName);
              }
            });
          });
        });
      }
    });
  });
}

createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
