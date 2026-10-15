import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { FieldZone } from '../../models/VersionPageModel';

// coordinatesJson/extractionMode are separate top-level page fields, NOT nested
// inside vRJson - vRJson stays scoped to validation rules (fields) only.
// coordinatesJson is a native FieldZone[], unlike vRJson/jsonBody which stay JSON strings.
export const SaveJsonAPi = async (uId: string, stateUId: string, pdfDocumentUId: string, jsonBody?: string, vRJson?: string, actualJsonBody?: string, coordinatesJson?: FieldZone[], extractionMode?: string) => {
  await simulateLatency();
  const page = mockApi.saveJson(uId, stateUId, pdfDocumentUId, jsonBody, vRJson, actualJsonBody, coordinatesJson, extractionMode === undefined ? null : extractionMode);
  return { status: 200, data: page };
};
