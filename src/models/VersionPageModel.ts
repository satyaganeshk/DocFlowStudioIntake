import { DocumentStatus } from '../store/useStore';

export interface HideCondition {
  condition: string; // e.g., "isCheckBoxTicked", "isMultipleDataPresent"
  fieldName: string; // If multiple fieldNames, use :: as separator
  fieldId?: string; // Unique identifier for the field
  restrictToSourcePage?: boolean; // AI-review screen only; when true, sourcePageNumber disambiguates a duplicate-named checkbox field
  sourcePageNumber?: number;
}

// Pixel rectangle, expressed in ORIGINAL page-image pixel coordinates
// (integers) - never in displayed/CSS pixels, so it stays meaningful
// regardless of viewport size or zoom level.
export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface ImageDimensions {
  width: number;
  height: number;
}

// A region drawn on a page's image. Free-form: not tied to a specific
// validation rule (a page can have any number of these; a rule can be
// covered by zero, one, or several). originalWidth/Height are stored
// alongside the rect so a saved zone can always be repositioned correctly
// later, regardless of the viewer's current size/zoom - see
// src/utils/zoneUtils.ts.
export interface FieldZone extends Rect {
  originalWidth: number;
  originalHeight: number;
}

export interface ValidationRule {
  fieldName: string;
  dataType: 'string' | 'boolean' | '';
  fieldType: string; // typo in original code, should be "fieldType"
  validationRule?: string;
  validationResult?: 'pass' | 'fail';
  id?: string; // optional field for unique identification
  hideCondition?: HideCondition[];
  fieldData?: string; // data associated with the field
  groupId?: string; // optional field for grouping
  trxFieldName?: string; // mapped transaction field name
  trxFieldCode?: string; // mapped transaction field code
}

// How this page's image(s) should be sent for extraction. Page-level, not
// per-rule. At most one is ever selected; undefined means none has been
// chosen yet (treated the same as "normal_flow" by the extraction pipeline -
// see document-ai-backend's buildExtractionImages). "normal_flow" is the
// explicit, selectable version of that same "send the full page, no
// crop/split" behavior. "three_split" auto-splits the page image into three
// parts - like "normal_flow", and unlike "crop"/"full_crop", it needs no
// drawn region (and is mutually exclusive with having one).
export type PageExtractionMode = 'crop' | 'full_crop' | 'three_split' | 'normal_flow';

export interface ModifiedJsonBodyModel {
  fields: ValidationRule[];
}

export interface ValidationResultModel {
  fieldName: string;
  value: string;
  expected: string;
  validationReason: string;
  status: 'pass' | 'fail';
}

export interface ValidationReport {
  validationResults: ValidationResultModel[];
  accuracy_score: string;
}

export interface VersionPageModel {
  uId: string;
  stateUId: string;
  pdfDocumentUId: string;
  documentName: string;
  comment: string;
  customPrompt: string;
  pdfDocumentTypeUid: string;
  pageNumber: number;
  status: DocumentStatus;
  blankdocumentImagePath: string;
  actualdocumentImagePath: string;
  actualJsonBody: string;
  isValidated: boolean;
  jsonBody: string;
  vRJson: string;
  updatedOn: string;
  modifiedJsonBody?: ModifiedJsonBodyModel; // optional new field
  validationResult: string;
  modifiedValidationResult: ValidationReport;
  // Top-level page fields (siblings of vRJson, not nested inside it).
  // coordinatesJson is a native FieldZone[] (not a JSON string) - unlike
  // vRJson/jsonBody, no parsing is needed to read it.
  coordinatesJson?: FieldZone[];
  extractionMode?: PageExtractionMode;
}
