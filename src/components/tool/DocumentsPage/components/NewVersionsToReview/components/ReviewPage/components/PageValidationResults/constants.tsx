import { DocumentMetadata, PageMetadata } from '../../../../../../../../../models/DocumentMetadataModel';

export interface PageValidationResult {
  pageMetadata: PageMetadata | null;
  score: number | null;
  passed: boolean;
}

export const getPageValidationResult = (metadata: DocumentMetadata | null, pageNumber: number | undefined): PageValidationResult => {
  const pageMetadata = metadata && pageNumber ? metadata.metadata[pageNumber - 1] || null : null;
  if (!pageMetadata) return { pageMetadata: null, score: null, passed: false };

  const fields = [...(pageMetadata.validationFields || []), ...(pageMetadata.requiredFields || [])];
  const score = fields.length > 0 ? Math.round((fields.filter((field) => field.status?.toLowerCase() === 'pass').length / fields.length) * 100) : null;
  const passed = pageMetadata.validationFieldsStatus?.toLowerCase() === 'pass' && pageMetadata.requiredFieldStatus?.toLowerCase() === 'pass';

  return { pageMetadata, score, passed };
};
