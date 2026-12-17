import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import svgr from "vite-plugin-svgr";

// https://vite.dev/config/
export default defineConfig({
  resolve: { dedupe: ["react", "react-dom"] },
  plugins: [
    react(),
    svgr({
      svgrOptions: {
        icon: true,
        // This will transform your SVG to a React component
        exportType: "named",
        namedExport: "ReactComponent",
      },
    }),
    {
      name: "google-maps-shortlink-resolver",
      configureServer(server) {
        server.middlewares.use("/__resolve-map-url", async (req, res) => {
          const r = req as unknown as { url?: string };
          const s = res as unknown as {
            statusCode: number;
            setHeader: (k: string, v: string) => void;
            end: (body: string) => void;
          };
          try {
            const rawReqUrl = r.url || "";
            const match = rawReqUrl.match(/[?&]url=([^&]+)/);
            const targetUrl = match ? decodeURIComponent(match[1]).trim() : "";
            if (!targetUrl) {
              s.statusCode = 400;
              s.setHeader("Content-Type", "application/json");
              s.end(JSON.stringify({ success: false, message: "Missing url" }));
              return;
            }

            const nodeFetch = (
              globalThis as unknown as {
                fetch: (
                  u: string,
                  init?: { redirect?: string; headers?: Record<string, string> }
                ) => Promise<{ url?: string }>;
              }
            ).fetch;

            const response = await nodeFetch(targetUrl, {
              redirect: "follow",
              headers: {
                "User-Agent":
                  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
              },
            });

            s.statusCode = 200;
            s.setHeader("Content-Type", "application/json");
            s.end(
              JSON.stringify({
                success: true,
                resolvedUrl: response.url || targetUrl,
              })
            );
          } catch (err) {
            s.statusCode = 200;
            s.setHeader("Content-Type", "application/json");
            s.end(
              JSON.stringify({
                success: false,
                message: String(err),
              })
            );
          }
        });
      },
    },
  ],
});
