import path from "path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { mochaPlugins } from "@getmocha/vite-plugins";

export default defineConfig({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  plugins: [...mochaPlugins(process.env as any), react()],
  server: {
    allowedHosts: true,
    port: 3030,
    strictPort: true,
  },
  build: {
    chunkSizeWarningLimit: 5000,
  },
  ssr: {
    noExternal: ["@supabase/supabase-js", "@supabase/postgrest-js", "@supabase/gotrue-js", "@supabase/realtime-js", "@supabase/storage-js", "@supabase/functions-js"],
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
