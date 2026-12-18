import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vitejs.dev/config/
export default defineConfig({
    plugins: [react()],
    // Omgår feil importrekkefølge for Highcharts i Vite dev (ScatterSeries-krasj).
    // Fikset i highcharts/highcharts#25403, men ikke sluppet etter 13.1.1. Fjern når Highcharts er oppdatert.
    optimizeDeps: {
        exclude: ["highcharts"],
    },      
    server: {
        host: true,
        proxy: {
            "/api": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
            "/proxy": {
                target: "http://127.0.0.1:3000",
                changeOrigin: true,
            },
            "/innloggetAnsatt": "http://127.0.0.1:3000",
            "/csrf-token": "http://127.0.0.1:3000",
        },
    },
    build: {
        sourcemap: true,
    },
});
