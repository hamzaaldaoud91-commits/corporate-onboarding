export interface UploadedDocument {
  id: string;
  documentType: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedAt: string;
}

export interface TradeLicenceOcr {
  succeeded: boolean;
  licenceNumber: string | null;
  legalType: string | null;
  issueDate: string | null;
  expiryDate: string | null;
}

export interface TradeLicenceUpload {
  document: UploadedDocument;
  ocr: TradeLicenceOcr;
}
