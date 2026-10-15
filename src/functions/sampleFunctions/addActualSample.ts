import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const addActualSample = async (formData: FormData) => {
  await simulateLatency();
  return mockApi.addActualSample(formData);
};
