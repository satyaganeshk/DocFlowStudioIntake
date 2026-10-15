import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export interface TriggerTrxMappingSyncPayload {
  trxMappingUIds: string[];
}

export interface TriggerTrxMappingSyncResponse {
  success: boolean;
  message?: string;
  data?: { synced: number };
}

export const triggerTrxMappingSync = async (payload: TriggerTrxMappingSyncPayload): Promise<TriggerTrxMappingSyncResponse> => {
  await simulateLatency();
  const data = mockApi.triggerTrxMappingSync(payload.trxMappingUIds);
  return { success: true, data };
};
