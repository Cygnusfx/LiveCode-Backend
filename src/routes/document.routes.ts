import express from "express";
import { Router } from "express";
import { requireAuth } from "../middleware/auth.middleware.js";
import {
  createDocument,
  deleteDocumentController,
  exportDocument,
  getDocument,
  getDocumentByRoomId,
  getDocumentsForUser,
  inviteMember,
  listDocumentMembers,
  listSharedDocuments,
  removeDocumentMember,
  renameDocument,
  updateMemberRoleController,
} from "../controllers/document.controller.js";

import {
  inviteLimiter,
  exportLimiter,
  createDocumentLimiter,
} from "../middleware/rateLimit.middleware.js";

const router = Router();

router.use(requireAuth);

router.get("/", getDocumentsForUser);
router.post("/", createDocumentLimiter, createDocument);
router.get("/shared", listSharedDocuments);
router.get("/room/:roomId", getDocumentByRoomId);
router.get("/:documentId", getDocument);
router.patch("/:documentId", renameDocument);
router.post("/:documentId/members", inviteLimiter, inviteMember);
router.delete("/:documentId", deleteDocumentController);
router.get("/:documentId/members", listDocumentMembers);
router.delete("/:documentId/members/:userId", removeDocumentMember);
router.patch("/:documentId/members/:userId", updateMemberRoleController);
router.get("/:documentId/export", exportLimiter, exportDocument);

export default router;
