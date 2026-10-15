import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { PublishSyncTasksResponse, GetPublishSyncTasksPayload } from '../../models/PublishSyncTaskModel';

export const getAllPublishSyncTasks = async (params: GetPublishSyncTasksPayload = {}): Promise<PublishSyncTasksResponse> => {
  await simulateLatency();
  return mockApi.getAllPublishSyncTasks(params);
};
