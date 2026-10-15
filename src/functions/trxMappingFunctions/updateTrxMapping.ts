import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { TransactionFieldUpdateRequest, TransactionFieldSingleResponse } from '../../models/TransactionFieldModel';

export const updateTrxMapping = async (field: TransactionFieldUpdateRequest): Promise<TransactionFieldSingleResponse | null> => {
  await simulateLatency();
  return mockApi.updateTrxMapping(field);
};
