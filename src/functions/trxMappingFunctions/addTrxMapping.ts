import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { TransactionFieldRequest, TransactionFieldResponse } from '../../models/TransactionFieldModel';

export const addTrxMapping = async (fields: TransactionFieldRequest[]): Promise<TransactionFieldResponse | null> => {
  await simulateLatency();
  return mockApi.addTrxMapping(fields);
};
