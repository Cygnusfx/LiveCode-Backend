import express from "express";
import cors from "cors";
import http from "http";
import { env } from "./config/env.js";
import { requireAuth } from "./middleware/auth.middleware.js";
import authRouter from "./routes/auth.routes.js";
import documentRouter from "./routes/document.routes.js";
import { errorHandler } from "./middleware/error.middleware.js";
import { attachWebSocketServer } from "./ws/setupWs.js";
import { setupPersistence } from "./ws/persistence.js";
import userRouter from "./routes/user.routes.js";

const app = express();

app.use(cors({ origin: env.clientOrigin, credentials: true }));
app.use(express.json());
app.use(errorHandler);

// Public route — no requireAuth, anyone can hit this
app.get("/health", (_req, res) => {
  res.json({ status: "ok" });
});

app.use("/api/auth", authRouter);
app.use("/api/documents", documentRouter);
app.use("/api/me", userRouter);

// app.listen(env.port, () => {
//   console.log(`API listening on http://localhost:${env.port}`);
// });

const server = http.createServer(app);

setupPersistence();
attachWebSocketServer(server);

server.listen(env.port, () => {
  console.log(`API + WS listening on http://localhost:${env.port}`);
});
