import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { UserRoles } from '../../store/useStore';

export type EscalationStatus = 'Escalated' | 'InProgress' | 'Resolved';

export const getAllEscalations = async (role: UserRoles, page: number = 1, pageSize: number = 10, status?: EscalationStatus, searchQuery?: string) => {
  await simulateLatency();
  return mockApi.getAllEscalations(role, page, pageSize, status, searchQuery);
};
