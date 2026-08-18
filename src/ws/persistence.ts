import { createRequire } from "module";
import type * as YNamespace from "yjs";
import { setPersistence } from "y-websocket/bin/utils";
import { prisma } from "../config/prisma.js";

const requireYjs = createRequire(import.meta.url);
const Y: typeof YNamespace = requireYjs("yjs");

const SAVE_DEBOUNCE_MS = 2000;
const saveTimers = new Map<string, NodeJS.Timeout>();

// Tracks, per room, the in-flight (or completed) promise for loading that
// room's content from the DB into the in-memory Y.Doc. Every save — both
// the debounced one and the final writeState flush — awaits this FIRST,
// so a save can never run before the load it depends on has finished.
// Without this, a fast refresh can close the connection before bindState's
// DB read completes, and writeState would save an empty doc, clobbering
// whatever was already persisted.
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
      // Store the load promise itself, so anyone trying to save this room
      // can wait for it before proceeding.
      const hydrate = (async () => {
        const doc = await prisma.document.findUnique({ where: { roomId } });
        if (doc?.content) {
          Y.applyUpdate(ydoc, doc.content);
        }
      })();

      hydrationPromises.set(roomId, hydrate);
      await hydrate; // bindState itself still awaits, same as before

      ydoc.on("update", () => {
        const existing = saveTimers.get(roomId);
        if (existing) clearTimeout(existing);

        const timer = setTimeout(async () => {
          // Wait for hydration before saving — guards the debounced path too,
          // in case an update event fires unusually early.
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

      // THE KEY FIX: never flush-save until we know the initial load has
      // actually finished. If bindState's DB read is still in flight when
      // the last client disconnects, this waits for it — so the ydoc we're
      // about to save is guaranteed to already contain the previously
      // persisted content (plus any real edits), never a blank doc.
      const hydrate = hydrationPromises.get(roomId);
      if (hydrate) await hydrate;

      await saveSnapshot(roomId, ydoc);
      hydrationPromises.delete(roomId);
    },
  });
}
