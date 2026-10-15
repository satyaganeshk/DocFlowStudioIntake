import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { TransactionFieldResponse } from '../../models/TransactionFieldModel';

export const getAllTrxMappings = async (): Promise<TransactionFieldResponse | null> => {
  await simulateLatency();
  return mockApi.getAllTrxMappings();
};
