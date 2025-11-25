export enum FileType {
  PDF = 'PDF',
  IMAGE = 'IMAGE',
  TEXT = 'TEXT',
  EXCEL = 'EXCEL',
  UNKNOWN = 'UNKNOWN'
}

export interface UploadedFile {
  id: string;
  name: string;
  type: FileType;
  mimeType: string;
  data: string; // Base64 for PDF/Image, Raw Text for Text/Excel
  size: number;
}

export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
  isError?: boolean;
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
}