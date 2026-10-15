import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const addNewState = async (formData: FormData) => {
  await simulateLatency();
  return mockApi.addNewState(formData);
};
