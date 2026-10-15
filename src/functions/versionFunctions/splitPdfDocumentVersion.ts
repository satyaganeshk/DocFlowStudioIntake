import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const splitPdfDocumentVersion = async (payload: { uId?: string; [key: string]: unknown }) => {
  await simulateLatency();
  return mockApi.splitPdfDocumentVersion(payload);
};
