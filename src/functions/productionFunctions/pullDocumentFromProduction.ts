import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { PullDataPayload } from '../../models/PublishSyncTaskModel';

export const pullDocumentFromProduction = async (payload: PullDataPayload) => {
  await simulateLatency();
  return mockApi.pullDocumentFromProduction(payload);
};
