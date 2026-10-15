import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { DocumentTypesModel } from '../../models/DocumentTypesModel';

export const updateDocumentType = async (documentType: DocumentTypesModel) => {
  await simulateLatency();
  return mockApi.updateDocumentType(documentType);
};
