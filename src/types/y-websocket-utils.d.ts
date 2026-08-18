declare module "y-websocket/bin/utils" {
  import type { IncomingMessage } from "http";
  import type WebSocket from "ws";
  import type * as Y from "yjs";

  export function setupWSConnection(
    conn: WebSocket,
    req: IncomingMessage,
    opts?: Record<string, unknown>,
  ): void;

  export function setPersistence(persistence: {
    bindState: (docName: string, ydoc: Y.Doc) => void | Promise<void>;
    writeState: (docName: string, ydoc: Y.Doc) => void | Promise<void>;
  }): void;
}
