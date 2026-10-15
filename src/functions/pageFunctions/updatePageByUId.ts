import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updatePageByUId = async (uId: string, vRJson: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.submitPageForReview(uId, vRJson, stateUId);
};
