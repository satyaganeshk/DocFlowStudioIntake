import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { FieldChangeModel } from '../../models/VersionUpgradeProposalModel';
import { DocumentMetadata } from '../../models/DocumentMetadataModel';

// Backend computes this preview purely in-memory against the staged (unsaved) field edits — never
// persisted. Returns the full DocumentMetadata breakdown (same shape getDocumentMetaDataByDocumentUId
// returns for a saved draft), not just a score, so the results modal can render immediately.
export const rerunActualDocumentValidation = async (pdfDocumentVersionUId: string, stateUId: string, fieldsAdded: FieldChangeModel[], fieldsModified: FieldChangeModel[], fieldsRemoved: FieldChangeModel[]): Promise<DocumentMetadata | null> => {
  await simulateLatency();
  return mockApi.rerunActualDocumentValidation(pdfDocumentVersionUId, stateUId, fieldsAdded, fieldsModified, fieldsRemoved);
};
