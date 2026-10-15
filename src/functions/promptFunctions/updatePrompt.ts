import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updatePrompt = async (uid: string, promptText: string) => {
  await simulateLatency();
  return mockApi.updatePrompt(uid, promptText);
};
