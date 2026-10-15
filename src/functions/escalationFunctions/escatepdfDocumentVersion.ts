import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const escalatePdfDocumentVersion = async (uId: string, stateUId: string, status: string, reason: string, location: string) => {
  await simulateLatency();
  const escalation = mockApi.escalatePdfDocumentVersion(uId, stateUId, status, reason, location);
  return { data: escalation };
};
