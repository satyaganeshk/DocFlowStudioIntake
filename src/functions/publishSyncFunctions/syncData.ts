import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export interface SyncDataPayload {
  stateUId: string;
  documentTypeUId: string[];
}

export const syncData = async (payload: SyncDataPayload) => {
  await simulateLatency();
  const data = mockApi.syncData(payload);
  return { status: 200, data };
};
