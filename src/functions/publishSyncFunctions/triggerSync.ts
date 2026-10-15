import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { PublishSyncTask, TriggerSyncPayload } from '../../models/PublishSyncTaskModel';

export const triggerSync = async (payload: TriggerSyncPayload): Promise<PublishSyncTask[]> => {
  await simulateLatency();
  return mockApi.triggerSync(payload);
};
