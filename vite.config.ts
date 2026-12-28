import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv, type Plugin } from "vite";
import { handleAnalyzeRequest } from "./api/_lib/handler.ts";

function localAnalyzeApiPlugin(fileEnv: Record<string, string>): Plugin {
  return {
    name: "briefready-local-api",
    configureServer(server) {
      server.middlewares.use("/api/analyze", (req, res) => {
        const chunks: Buffer[] = [];
        req.on("data", (chunk: Buffer) => chunks.push(chunk));
        req.on("end", async () => {
          let parsedBody: unknown = null;
          if (chunks.length > 0) {
            try {
              parsedBody = JSON.parse(Buffer.concat(chunks).toString("utf8"));
            } catch {
              parsedBody = null;
            }
          }

          // Process environment takes precedence over .env / .env.local files.
          const env: Record<string, string | undefined> = {
            ...fileEnv,
            ...process.env,
          };

          const result = await handleAnalyzeRequest({
            method: req.method || "GET",
            body: parsedBody,
            clientIp: req.socket.remoteAddress || "127.0.0.1",
            env,
          });

          if (result.headers) {
            for (const [key, value] of Object.entries(result.headers)) {
              res.setHeader(key, value);
            }
          }
          res.statusCode = result.status;
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.setHeader("Cache-Control", "no-store");
          res.end(JSON.stringify(result.body));
        });
      });
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const fileEnv = loadEnv(mode, process.cwd(), "");
  return {
    plugins: [react(), tailwindcss(), localAnalyzeApiPlugin(fileEnv)],
  };
});
