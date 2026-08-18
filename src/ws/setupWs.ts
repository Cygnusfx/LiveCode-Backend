import type { Server as HttpServer, IncomingMessage } from "http";
import { WebSocketServer } from "ws";
import { setupWSConnection } from "y-websocket/bin/utils";
import { verifyToken } from "../utils/verifyToken.js";
import { prisma } from "../config/prisma.js";

function parseConnectionRequest(req: IncomingMessage): {
  roomId: string;
  token: string | null;
} {
  const url = new URL(req.url ?? "", "http://localhost");
  const roomId = url.pathname.slice(1);
  const token = url.searchParams.get("token");
  return { roomId, token };
}

export function attachWebSocketServer(httpServer: HttpServer): void {
  // noServer: true — we control exactly when the handshake completes,
  // instead of `ws` accepting the connection automatically.
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", async (req, socket, head) => {
    const { roomId, token } = parseConnectionRequest(req);

    if (!token) {
      socket.destroy(); // reject BEFORE the handshake completes
      return;
    }

    let user;
    try {
      user = await verifyToken(token);
    } catch {
      socket.destroy();
      return;
    }

    const document = await prisma.document.findUnique({ where: { roomId } });
    if (!document) {
      socket.destroy();
      return;
    }

    const membership = await prisma.documentMember.findUnique({
      where: {
        documentId_userId: { documentId: document.id, userId: user.id },
      },
    });
    if (!membership) {
      socket.destroy();
      return;
    }

    console.log(
      `WS connection: user ${user.email} joined room ${roomId} as ${membership.role}`,
    );

    // ONLY NOW do we complete the handshake — the client's browser has
    // been sitting in "connecting" state this whole time, so it hasn't
    // sent a single byte yet. setupWSConnection attaches its message
    // listener synchronously inside this callback, before the client
    // can possibly send its first sync message.
    wss.handleUpgrade(req, socket, head, (conn) => {
      wss.emit("connection", conn, req);
    });
  });

  wss.on("connection", (conn, req) => {
    setupWSConnection(conn, req);
  });

  console.log("WebSocket server attached (Yjs sync via y-websocket)");
}
