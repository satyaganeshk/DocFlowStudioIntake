import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { UpdateTitles } from '../../models/DocumentTypesModel';

export const updatePdfDocumentTitle = async (reqBody: UpdateTitles) => {
  await simulateLatency();
  return mockApi.updatePdfDocumentTitle(reqBody);
};
