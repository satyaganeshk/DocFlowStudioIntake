import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const updateVersionMismatchDetectionForState = async (uid: string, versionMismatchDetectionEnabled: boolean) => {
  await simulateLatency();
  return mockApi.updateVersionMismatchDetectionForState(uid, versionMismatchDetectionEnabled);
};
