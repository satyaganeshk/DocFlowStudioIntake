import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { DeleteSyncTaskModel } from '../../models/PublishSyncTaskModel';

export interface DeleteSyncCardResult {
  ok: boolean;
  deleted: string[];
  notFound: string[];
}

export const deleteSyncCard = async (payload: DeleteSyncTaskModel): Promise<DeleteSyncCardResult> => {
  await simulateLatency();
  const body = mockApi.deleteSyncTasks(payload);
  // Treat "notFound" as a successful no-op deletion.
  return { ok: body.success, deleted: body.data.deleted, notFound: body.data.notFound };
};
