import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const resolveEscalation = async (uId: string, stateUId: string) => {
  await simulateLatency();
  const escalation = mockApi.resolveEscalation(uId, stateUId);
  return { ...escalation, success: !!escalation };
};
