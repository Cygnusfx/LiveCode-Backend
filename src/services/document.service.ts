import { prisma } from "../config/prisma.js";
import { DocumentRole, DocumentSummaryDto } from "../types/dto.js";
import { AppError } from "../utils/AppError.js";
import { revokeConnection, closeRoom } from "../ws/setupWs.js";

export async function createDocument(userId: string, title: string) {
  return prisma.document.create({
    data: {
      title,
      ownerId: userId,
      members: {
        create: { userId, role: "OWNER" },
      },
    },
  });
}

export async function listRecentDocumentsForUser(userId: string) {
  const memberships = await prisma.documentMember.findMany({
    where: { userId },
    include: { document: { include: { owner: true } } },
    orderBy: { document: { updatedAt: "desc" } },
    take: 20,
  });
  return memberships.map((m: any) => ({
    id: m.document.id,
    title: m.document.title,
    roomId: m.document.roomId,
    updatedAt: m.document.updatedAt,
    role: m.role,
    ownerEmail: m.document.owner.email,
    username: m.document.owner.username,
  }));
}

export async function getDocumentForUser(documentId: string, userId: string) {
  const membership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId } },
    include: { document: { include: { owner: true } } },
  });

  if (!membership) {
    throw new AppError("Document not found", 404);
  }

  return { ...membership.document, role: membership.role as DocumentRole };
}

export async function renameDocument(
  documentId: string,
  userId: string,
  title: string,
) {
  const membership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId } },
  });

  if (!membership) {
    throw new AppError("Document not found", 404);
  }
  if (membership.role === "VIEWER") {
    throw new AppError(
      "You do not have permission to rename this document",
      403,
    );
  }

  return prisma.document.update({ where: { id: documentId }, data: { title } });
}

export async function getDocumentByRoomIdForUser(
  roomId: string,
  userId: string,
) {
  const document = await prisma.document.findUnique({ where: { roomId } });

  if (!document) {
    throw new AppError("Document not found", 404);
  }

  const membership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId: document.id, userId } },
  });

  if (!membership) {
    throw new AppError("Document not found", 404);
  }

  return { ...document, role: membership.role as DocumentRole };
}

// export async function inviteMembers(
//   documentId: string,
//   emails: string[],
//   role: "EDITOR" | "VIEWER",
// ) {
//   const results: { email: string; success: boolean; message?: string }[] = [];

//   for (const email of emails) {
//     const invitee = await prisma.user.findUnique({ where: { email } });
//     if (!invitee) {
//       results.push({ email, success: false, message: "No account found" });
//       continue;
//     }
//     await prisma.documentMember.upsert({
//       where: { documentId_userId: { documentId, userId: invitee.id } },
//       update: { role },
//       create: { documentId, userId: invitee.id, role },
//     });
//     results.push({ email, success: true });
//   }

//   return results;
// }

export async function inviteMembers(
  documentId: string,
  emails: string[],
  role: "EDITOR" | "VIEWER",
) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document) throw new AppError("Document not found", 404);

  const results: { email: string; success: boolean; message?: string }[] = [];

  for (const email of emails) {
    const invitee = await prisma.user.findUnique({ where: { email } });
    if (!invitee) {
      results.push({ email, success: false, message: "No account found" });
      continue;
    }
    if (invitee.id === document.ownerId) {
      results.push({
        email,
        success: false,
        message: "This person already owns the document",
      });
      continue;
    }

    await prisma.documentMember.upsert({
      where: { documentId_userId: { documentId, userId: invitee.id } },
      update: { role },
      create: { documentId, userId: invitee.id, role },
    });
    results.push({ email, success: true });
  }

  return results;
}

export async function deleteDocument(
  documentId: string,
  userId: string,
): Promise<void> {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document) throw new AppError("Document not found", 404);
  if (document.ownerId !== userId) {
    throw new AppError("Only the owner can delete this document", 403);
  }
  await prisma.document.delete({ where: { id: documentId } });
  closeRoom(document.roomId, 4004, "Document deleted");
}

export async function listMembers(documentId: string, requesterId: string) {
  const requesterMembership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId: requesterId } },
  });
  if (!requesterMembership) throw new AppError("Document not found", 404);

  const members = await prisma.documentMember.findMany({
    where: { documentId },
    include: { user: true },
    orderBy: { joinedAt: "asc" },
  });

  return members.map((m: any) => ({
    userId: m.userId,
    email: m.user.email,
    role: m.role,
    username: m.user.username,
    avatarUrl: m.user.avatarUrl,
  }));
}

// export async function removeMember(
//   documentId: string,
//   requesterId: string,
//   targetUserId: string,
// ) {
//   const requesterMembership = await prisma.documentMember.findUnique({
//     where: { documentId_userId: { documentId, userId: requesterId } },
//   });
//   if (!requesterMembership || requesterMembership.role === "VIEWER") {
//     throw new AppError("You do not have permission to remove members", 403);
//   }

//   const document = await prisma.document.findUnique({
//     where: { id: documentId },
//   });
//   if (document?.ownerId === targetUserId) {
//     throw new AppError("The owner cannot be removed", 400);
//   }

//   await prisma.documentMember.delete({
//     where: { documentId_userId: { documentId, userId: targetUserId } },
//   });
// }

export async function removeMember(
  documentId: string,
  requesterId: string,
  targetUserId: string,
) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document) throw new AppError("Document not found", 404);

  const isSelfRemoval = requesterId === targetUserId;

  if (document.ownerId === targetUserId) {
    throw new AppError(
      isSelfRemoval
        ? "As the owner, you cannot leave this document. Delete it instead."
        : "The owner cannot be removed",
      400,
    );
  }

  if (!isSelfRemoval) {
    const requesterMembership = await prisma.documentMember.findUnique({
      where: { documentId_userId: { documentId, userId: requesterId } },
    });
    if (!requesterMembership || requesterMembership.role === "VIEWER") {
      throw new AppError("You do not have permission to remove members", 403);
    }
  }

  await prisma.documentMember.delete({
    where: { documentId_userId: { documentId, userId: targetUserId } },
  });
  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (doc) revokeConnection(doc.roomId, targetUserId, 4003, "Access revoked");
}

export async function updateMemberRole(
  documentId: string,
  requesterId: string,
  targetUserId: string,
  newRole: "EDITOR" | "VIEWER",
) {
  const document = await prisma.document.findUnique({
    where: { id: documentId },
  });
  if (!document) throw new AppError("Document not found", 404);

  if (document.ownerId === targetUserId) {
    throw new AppError("The owner's role cannot be changed", 400);
  }

  const requesterMembership = await prisma.documentMember.findUnique({
    where: { documentId_userId: { documentId, userId: requesterId } },
  });
  if (!requesterMembership || requesterMembership.role === "VIEWER") {
    throw new AppError("You do not have permission to change roles", 403);
  }

  const updated = await prisma.documentMember.update({
    where: { documentId_userId: { documentId, userId: targetUserId } },
    data: { role: newRole },
  });

  const doc = await prisma.document.findUnique({ where: { id: documentId } });
  if (doc)
    revokeConnection(doc.roomId, targetUserId, 4003, "Permissions changed");

  return updated;
}

export async function listSharedWithUser(userId: string) {
  const memberships = await prisma.documentMember.findMany({
    where: {
      userId,
      document: { ownerId: { not: userId } }, // exclude docs I own
    },
    include: { document: { include: { owner: true } } },
    orderBy: { document: { updatedAt: "desc" } },
  });

  return memberships.map((m: any) => ({
    id: m.document.id,
    title: m.document.title,
    roomId: m.document.roomId,
    updatedAt: m.document.updatedAt,
    role: m.role,
    ownerEmail: m.document.owner.email,
    username: m.document.owner.username,
    avatarUrl: m.document.owner.avatarUrl,
  }));
}
