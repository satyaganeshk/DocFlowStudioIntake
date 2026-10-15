import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getEscalationByVersionUId = async (versionUId: string, stateUId: string) => {
  await simulateLatency();
  return mockApi.getEscalationByVersionUId(versionUId, stateUId);
};
