export type DocumentRole = 'OWNER' | 'EDITOR' | 'VIEWER';

export interface DocumentSummaryDto {
  id: string;
  title: string;
  roomId: string;
  updatedAt: string;
  role: DocumentRole;
  ownerEmail: string;
  username: string;
}

export interface CreateDocumentBody {
  title?: string;
}

export interface JoinDocumentBody {
  roomId: string;
}

export type ExportFormat = 'pdf' | 'docx';
