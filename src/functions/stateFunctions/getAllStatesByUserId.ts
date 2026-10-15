import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { StateModel } from '../../models/StateModel';

export const getAllStatesByUserID = async (uId: string): Promise<StateModel[] | undefined> => {
  await simulateLatency();
  return mockApi.getAllStatesByUserId(uId);
};
