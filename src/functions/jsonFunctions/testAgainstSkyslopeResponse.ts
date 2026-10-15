import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const testAgainstSkyslopeResponse = async (reqBody: Record<string, unknown>) => {
  await simulateLatency();
  return mockApi.testAgainstSkyslopeResponse(reqBody);
};
