import express from "express";
import http from "http";
import path from "path";
import { fileURLToPath } from "url";
import apiRouter from "./routes/api";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(express.json());
app.use("/api", apiRouter);

export function startServer(initialPort: number = 3000, staticPath?: string): Promise<number> {
  if (staticPath) {
    app.use(express.static(staticPath));
    app.get('*', (req, res) => {
        if (!req.path.startsWith('/api')) {
             res.sendFile(path.join(staticPath, 'index.html'));
        }
    });
  }

  return new Promise((resolve, reject) => {
    const tryPort = (port: number) => {
      const server = http.createServer(app);
      
      server.on("error", (err: any) => {
        if (err.code === "EADDRINUSE") {
          console.log(`Port ${port} is busy, trying ${port + 1}`);
          tryPort(port + 1);
        } else {
          reject(err);
        }
      });

      server.listen(port, () => {
        console.log(`Server listening on port ${port}`);
        resolve(port);
      });
    };

    tryPort(initialPort);
  });
}
