import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:5000",
        changeOrigin: true,
      },
    },
  },
  build: {
    // Route-level lazy loading keeps the storefront entry small; these groups
    // keep large 3D and animation libraries cacheable as separate assets.
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: "three-core",
              test: /node_modules[\\/](?:three|three-stdlib)[\\/]/,
              priority: 30,
              includeDependenciesRecursively: false,
              maxSize: 430_000,
            },
            {
              name: "three-react",
              test: /node_modules[\\/]@react-three[\\/]/,
              priority: 25,
              includeDependenciesRecursively: false,
              maxSize: 430_000,
            },
            {
              name: "three-extras",
              test: /node_modules[\\/](?:maath|@dimforge|camera-controls|meshline)[\\/]/,
              priority: 22,
              includeDependenciesRecursively: false,
              maxSize: 300_000,
            },
            {
              name: "motion-vendor",
              test: /node_modules[\\/](?:gsap|lenis)[\\/]/,
              priority: 18,
              includeDependenciesRecursively: false,
              maxSize: 300_000,
            },
            {
              name: "react-vendor",
              test: /node_modules[\\/](?:react|react-dom|react-router-dom|scheduler)[\\/]/,
              priority: 12,
              includeDependenciesRecursively: false,
              maxSize: 300_000,
            },
          ],
        },
      },
    },
  },
});
