export interface ValidationField {
  dataAttribute: string;
  value: any;
  status: string;
  validationResult: string;
  pageNumber: number;
  sequenceNo: number;
  isTRXField: boolean;
  fieldCode: string;
  dataType: string;
  format: string;
  fieldName: string;
}

export interface RequiredField {
  dataAttribute: string;
  value: any;
  status: string;
  validationResult: string;
  pageNumber: number;
  sequenceNo: number;
  isTRXField: boolean;
  fieldCode: string;
  dataType: string;
  format: string;
  fieldName: string;
}

export interface ExtractedField {
  dataAttribute: string;
  value: any;
  status: string;
  validationResult: string;
  pageNumber: number;
  sequenceNo: number;
  isTRXField: boolean;
  fieldCode: string;
  dataType: string;
  format: string;
  fieldName: string;
}

export interface AIProcessingFieldModel {
  fieldName: string; // classification / version
  value: string;
  result: string;
  expectedValue: string; // expected value for field
  message: string; // tool tip
  type?: string; // Info, Expected, etc.
}

export interface PageMetadata {
  validationFieldsStatus: string;
  validationFields: ValidationField[];
  requiredFieldStatus: string;
  requiredFields: RequiredField[];
  extractedFields: ExtractedField[];
  txnExtractedFields?: ExtractedField[];
}

export interface DocumentMetadata {
  metaDataStatus?: string; // "InProgress" | "Completed" | "Failed" (from API)
  status?: string; // the linked document version's status (e.g. "Escalated", "Testing")
  totalPage: number;
  documentName: string;
  documentScore: number;
  classification: string;
  fileUrl?: string;
  actualSampleTestedOn?: string;
  ActualVersionDetails: {
    checks: AIProcessingFieldModel[];
    message?: string;
    metadataStatus?: string; // "Inprogress" | "completed" | "error"
  };
  metadata: PageMetadata[];
}
