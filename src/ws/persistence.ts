import { createRequire } from "module";
import type * as YNamespace from "yjs";
import { setPersistence } from "y-websocket/bin/utils";
import { prisma } from "../config/prisma.js";

const requireYjs = createRequire(import.meta.url);
const Y: typeof YNamespace = requireYjs("yjs");

const SAVE_DEBOUNCE_MS = 2000;
const saveTimers = new Map<string, NodeJS.Timeout>();

const hydrationPromises = new Map<string, Promise<void>>();

async function saveSnapshot(
  roomId: string,
  ydoc: YNamespace.Doc,
): Promise<void> {
  const update = Y.encodeStateAsUpdate(ydoc);
  try {
    await prisma.document.update({
      where: { roomId },
      data: { content: Buffer.from(update) },
    });
  } catch (err) {
    console.error(`Failed to save document for room ${roomId}:`, err);
  }
}

export function setupPersistence(): void {
  setPersistence({
    bindState: async (roomId, ydoc) => {
      const hydrate = (async () => {
        const doc = await prisma.document.findUnique({ where: { roomId } });
        if (doc?.content) {
          Y.applyUpdate(ydoc, doc.content);
        }
      })();

      hydrationPromises.set(roomId, hydrate);
      await hydrate;

      ydoc.on("update", () => {
        const existing = saveTimers.get(roomId);
        if (existing) clearTimeout(existing);

        const timer = setTimeout(async () => {
          await hydrationPromises.get(roomId);
          saveSnapshot(roomId, ydoc);
          saveTimers.delete(roomId);
        }, SAVE_DEBOUNCE_MS);

        saveTimers.set(roomId, timer);
      });
    },

    writeState: async (roomId, ydoc) => {
      const timer = saveTimers.get(roomId);
      if (timer) {
        clearTimeout(timer);
        saveTimers.delete(roomId);
      }

      const hydrate = hydrationPromises.get(roomId);
      if (hydrate) await hydrate;

      await saveSnapshot(roomId, ydoc);
      hydrationPromises.delete(roomId);
    },
  });
}
