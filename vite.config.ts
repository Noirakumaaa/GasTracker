import { reactRouter } from "@react-router/dev/vite"
import tailwindcss from "@tailwindcss/vite"
import { defineConfig, loadEnv } from "vite"

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    plugins: [tailwindcss(), reactRouter()],
    resolve: {
      tsconfigPaths: true,
    },
    server: {
      host: "0.0.0.0",
      port: env.PORT ? Number(env.PORT) : 4000,
      proxy: {
        "/api": {
          target: env.VITE_API_URL || "http://localhost:4001",
          changeOrigin: true,
          secure: false,
        },

      },
      allowedHosts: ["gastracker.nathdomain.com"]
    }
  }
})
