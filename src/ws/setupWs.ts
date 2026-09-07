import type { Server as HttpServer, IncomingMessage } from "http";
import { WebSocketServer } from "ws";
import { setupWSConnection } from "y-websocket/bin/utils";
import { verifyToken } from "../utils/verifyToken.js";
import { prisma } from "../config/prisma.js";

const connectionAttempts = new Map<
  string,
  { count: number; resetAt: number }
>();

function isRateLimited(userId: string): boolean {
  const now = Date.now();
  const entry = connectionAttempts.get(userId);

  if (!entry || now > entry.resetAt) {
    connectionAttempts.set(userId, { count: 1, resetAt: now + 60_000 });
    return false;
  }

  entry.count++;
  return entry.count > 30; // 30 connection attempts per minute per user
}

interface TrackedConnection {
  ws: WebSocket;
  userId: string;
}
const roomConnections = new Map<string, Set<TrackedConnection>>();

function registerConnection(roomId: string, conn: TrackedConnection) {
  if (!roomConnections.has(roomId)) roomConnections.set(roomId, new Set());
  roomConnections.get(roomId)!.add(conn);
}

function unregisterConnection(roomId: string, conn: TrackedConnection) {
  roomConnections.get(roomId)?.delete(conn);
  if (roomConnections.get(roomId)?.size === 0) roomConnections.delete(roomId);
}

export function revokeConnection(
  roomId: string,
  userId: string,
  code: number,
  reason: string,
) {
  const conns = roomConnections.get(roomId);
  if (!conns) return;
  for (const conn of conns) {
    if (conn.userId === userId) {
      conn.ws.close(code, reason);
    }
  }
}

export function closeRoom(roomId: string, code: number, reason: string) {
  const conns = roomConnections.get(roomId);
  if (!conns) return;
  for (const conn of conns) {
    conn.ws.close(code, reason);
  }
  roomConnections.delete(roomId);
}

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
  const wss = new WebSocketServer({ noServer: true });

  httpServer.on("upgrade", async (req, socket, head) => {
    const { roomId, token } = parseConnectionRequest(req);

    if (!token) {
      socket.destroy();
      return;
    }

    let user;
    try {
      user = await verifyToken(token);
    } catch {
      socket.destroy();
      return;
    }

    if (isRateLimited(user.id)) {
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

    // console.log(
    //   `WS connection: user ${user.email} joined room ${roomId} as ${membership.role}`,
    // );

    // wss.handleUpgrade(req, socket, head, (conn) => {
    //   wss.emit("connection", conn, req);
    // });
    wss.handleUpgrade(req, socket, head, (conn) => {
      wss.emit("connection", conn, req, { roomId, userId: user.id });
    });
  });

  // wss.on("connection", (conn, req) => {
  //   setupWSConnection(conn, req);
  // });
  wss.on(
    "connection",
    (
      conn: any,
      req: IncomingMessage,
      meta: { roomId: string; userId: string },
    ) => {
      const tracked: TrackedConnection = { ws: conn, userId: meta.userId };
      registerConnection(meta.roomId, tracked);

      conn.on("close", () => {
        unregisterConnection(meta.roomId, tracked);
      });

      setupWSConnection(conn, req);
    },
  );

  console.log("WebSocket server attached (Yjs sync via y-websocket)");
}
