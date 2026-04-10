import { defineConfig, Plugin } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";
import { copyFileSync, existsSync } from "fs";

// Plugin to ensure .htaccess is copied to dist
const copyHtaccessPlugin = (): Plugin => {
  return {
    name: 'copy-htaccess',
    closeBundle() {
      const htaccessPath = path.resolve(__dirname, '.htaccess');
      const distPath = path.resolve(__dirname, 'dist/.htaccess');
      
      if (existsSync(htaccessPath)) {
        try {
          copyFileSync(htaccessPath, distPath);
          console.log('✓ .htaccess copied to dist folder');
        } catch (error) {
          console.warn('⚠ Could not copy .htaccess:', error);
        }
      }
    },
  };
};

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(), 
    mode === "development" && componentTagger(),
    copyHtaccessPlugin(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  build: {
    outDir: 'dist',
    assetsDir: 'assets',
    // Ensure proper chunking
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
  // Base path - set to '/' for root deployment
  base: '/',
}));
