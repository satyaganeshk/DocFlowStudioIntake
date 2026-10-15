import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const addDocumentVersion = async (formData: FormData) => {
  await simulateLatency();
  return mockApi.addDocumentVersion(formData);
};
