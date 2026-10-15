import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { FieldChangeModel } from '../../models/VersionUpgradeProposalModel';

export const applyVersionUpgradeProposalFieldEdits = async (pdfDocumentVersionUId: string, stateUId: string, fieldsAdded: FieldChangeModel[], fieldsModified: FieldChangeModel[], fieldsRemoved: FieldChangeModel[], fieldsMissing: FieldChangeModel[]): Promise<boolean> => {
  await simulateLatency();
  return mockApi.applyVersionUpgradeProposalFieldEdits(pdfDocumentVersionUId, stateUId, fieldsAdded, fieldsModified, fieldsRemoved, fieldsMissing);
};
