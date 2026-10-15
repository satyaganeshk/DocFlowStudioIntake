import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const requestChange = async (uId: string, vRJson: string, comment: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.requestChange(uId, vRJson, comment, stateUId);
};
