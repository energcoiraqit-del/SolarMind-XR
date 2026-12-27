import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// GitHub Pages serves the site under /<repo-name>/, so production builds use that base path by default.
// Hosts that serve from the domain root (e.g. Vercel) set BASE_PATH=/ at build time.
export default defineConfig(({ command }) => ({
  base: process.env.BASE_PATH ?? (command === 'build' ? '/SolarMind-XR/' : '/'),
  plugins: [react(), tailwindcss()],
}));
