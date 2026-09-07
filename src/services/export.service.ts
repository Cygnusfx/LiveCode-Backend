import * as Y from "yjs";
import htmlToDocx from "html-to-docx";
import { QuillDeltaToHtmlConverter } from "quill-delta-to-html";
import { prisma } from "../config/prisma.js";
import { AppError } from "../utils/AppError.js";

async function getDocumentHtml(
  documentId: string,
): Promise<{ title: string; html: string }> {
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (!doc) throw new AppError("Document not found", 404);

  const ydoc = new Y.Doc();
  if (doc.content) {
    Y.applyUpdate(ydoc, doc.content);
  }
  const ytext = ydoc.getText("quill");
  const delta = ytext.toDelta();

  const converter = new QuillDeltaToHtmlConverter(delta, {});
  let bodyHtml = converter.convert();

  return { title: doc.title, html: bodyHtml };
}

export async function exportAsDocx(documentId: string): Promise<Buffer> {
  const { html } = await getDocumentHtml(documentId);

  const result = await htmlToDocx(html, undefined, {
    orientation: "portrait",
    // font: "Georgia",
    fontSize: 24, // HIP (half-points) — 24 = 12pt
    title: "Exported document",
  });

  if (Buffer.isBuffer(result)) return result;
  if (result instanceof Blob) return Buffer.from(await result.arrayBuffer());
  return Buffer.from(result as ArrayBuffer);
}

export { getDocumentHtml };
