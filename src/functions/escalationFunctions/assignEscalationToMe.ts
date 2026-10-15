import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const assignEscalationToMe = async (uId: string, stateUId: string) => {
  await simulateLatency();
  const escalation = mockApi.assignEscalationToMe(uId, stateUId);
  return { ...escalation, success: !!escalation };
};
