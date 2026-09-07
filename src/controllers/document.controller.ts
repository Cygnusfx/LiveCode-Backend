import { Request, Response } from "express";
import { asyncHandler } from "../utils/asyncHandler.js";
import { AppError } from "../utils/AppError.js";
import * as documentService from "../services/document.service.js";
import { DocumentSummaryDto } from "../types/dto.js";
import * as exportService from "../services/export.service.js";

// POST /api/documents — create a new document
export const createDocument = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const title = req.body.title?.trim();
    if (title !== undefined && title.length === 0) {
      throw new AppError("Title cannot be empty", 400);
    }

    const doc = await documentService.createDocument(
      req.user.id,
      title || "Untitled",
    );
    res.status(201).json(doc);
  },
);

// GET /api/documents — list current user's recent documents
export const getDocumentsForUser = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const docs = await documentService.listRecentDocumentsForUser(req.user.id);
    const response: DocumentSummaryDto[] = docs.map((d: any) => ({
      id: d.id,
      title: d.title,
      roomId: d.roomId,
      updatedAt: d.updatedAt.toISOString(),
      role: d.role,
      ownerEmail: d.ownerEmail,
      username: d.username,
    }));

    res.json(response);
  },
);

// GET /api/documents/:documentId — get a specific document for the current user
export const getDocument = asyncHandler(async (req: Request, res: Response) => {
  if (!req.user) throw new AppError("Not authenticated", 401);
  const doc = await documentService.getDocumentForUser(
    req.params.documentId as string,
    req.user.id,
  );
  res.json(doc);
});

// GET /api/documents/room/:roomId — "open via link" entry point.
// Strict: 404s unless this user already has a membership row.
export const getDocumentByRoomId = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const doc = await documentService.getDocumentByRoomIdForUser(
      req.params.roomId as string,
      req.user.id,
    );

    res.json(doc);
  },
);

// POST /api/documents/:documentId/members — invite someone by email + role
// export const inviteMember = asyncHandler(
//   async (req: Request, res: Response) => {
//     if (!req.user) throw new AppError("Not authenticated", 401);

//     const { email, role } = req.body;
//     if (!email?.trim()) throw new AppError("Email is required", 400);
//     if (role !== "EDITOR" && role !== "VIEWER") {
//       throw new AppError("Role must be EDITOR or VIEWER", 400);
//     }

//     const inviterAccess = await documentService.getDocumentForUser(
//       req.params.documentId as string,
//       req.user.id,
//     );
//     if (inviterAccess.role === "VIEWER") {
//       throw new AppError("Viewers cannot invite other people", 403);
//     }

//     const membership = await documentService.inviteMember(
//       req.params.documentId as string,
//       email.trim(),
//       role,
//     );

//     res.status(201).json(membership);
//   },
// );
export const inviteMember = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const { emails, role } = req.body;
    if (!Array.isArray(emails) || emails.length === 0) {
      throw new AppError("At least one email is required", 400);
    }
    if (role !== "EDITOR" && role !== "VIEWER") {
      throw new AppError("Role must be EDITOR or VIEWER", 400);
    }

    const inviterAccess = await documentService.getDocumentForUser(
      req.params.documentId as string,
      req.user.id,
    );
    if (inviterAccess.role === "VIEWER") {
      throw new AppError("Viewers cannot invite other people", 403);
    }

    const results = await documentService.inviteMembers(
      req.params.documentId as string,
      emails.map((e) => e.trim()).filter(Boolean),
      role as "EDITOR" | "VIEWER",
    );

    res.status(201).json(results);
  },
);

export const renameDocument = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const { title } = req.body;
    if (!title?.trim()) {
      throw new AppError("Title is required", 400);
    }

    const updated = await documentService.renameDocument(
      req.params.documentId as string,
      req.user.id,
      title.trim(),
    );

    res.json(updated);
  },
);

export const deleteDocumentController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    await documentService.deleteDocument(
      req.params.documentId as string,
      req.user.id,
    );
    res.status(204).send();
  },
);

export const listDocumentMembers = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const members = await documentService.listMembers(
      req.params.documentId as string,
      req.user.id,
    );
    res.json(members);
  },
);

export const removeDocumentMember = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    await documentService.removeMember(
      req.params.documentId as string,
      req.user.id,
      req.params.userId as string,
    );
    res.status(204).send();
  },
);

export const updateMemberRoleController = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const { role } = req.body;
    if (role !== "EDITOR" && role !== "VIEWER") {
      throw new AppError("Role must be EDITOR or VIEWER", 400);
    }

    const updated = await documentService.updateMemberRole(
      req.params.documentId as string,
      req.user.id,
      req.params.userId as string,
      role,
    );

    res.json(updated);
  },
);

export const listSharedDocuments = asyncHandler(
  async (req: Request, res: Response<DocumentSummaryDto[]>) => {
    if (!req.user) throw new AppError("Not authenticated", 401);
    const docs = await documentService.listSharedWithUser(req.user.id);
    res.json(
      docs.map((d: any) => ({
        id: d.id,
        title: d.title,
        roomId: d.roomId,
        updatedAt: d.updatedAt.toISOString(),
        role: d.role,
        ownerEmail: d.ownerEmail,
        username: d.username,
        avatarUrl: d.avatarUrl,
      })),
    );
  },
);

export const exportDocument = asyncHandler(
  async (req: Request, res: Response) => {
    if (!req.user) throw new AppError("Not authenticated", 401);

    const doc = await documentService.getDocumentForUser(
      req.params.documentId as string,
      req.user.id,
    );

    const buffer = await exportService.exportAsDocx(
      req.params.documentId as string,
    );

    res.writeHead(200, {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "Content-Disposition": `attachment; filename="${doc.title}.docx"`,
      "Content-Length": buffer.length,
    });
    res.end(buffer);
  },
);
