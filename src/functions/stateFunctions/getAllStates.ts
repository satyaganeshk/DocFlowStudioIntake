import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { StateModel, StateMetrics } from '../../models/StateModel';

export interface GetAllStatesParams {
  page?: number;
  pageSize?: number;
  searchQuery?: string;
}

export interface GetAllStatesResponse {
  data: StateModel[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface StateMetricsItem {
  stateUId: string;
  metrics: StateMetrics;
}

export interface GetStateMetricsParams {
  page?: number;
  pageSize?: number;
}

// GET ALL STATES (without metrics - fast loading)
export const getAllStates = async (params?: GetAllStatesParams): Promise<GetAllStatesResponse | undefined> => {
  await simulateLatency();
  let states = mockApi.getAllStates();
  if (params?.searchQuery?.trim()) {
    const q = params.searchQuery.trim().toLowerCase();
    states = states.filter((s) => s.stateName.toLowerCase().includes(q));
  }
  return { data: states, totalCount: states.length, page: params?.page ?? 1, pageSize: params?.pageSize ?? 1000 };
};

// GET STATE METRICS (for paginated states - same params as getAllStates)
export const getStateMetrics = async (params?: GetStateMetricsParams): Promise<StateMetricsItem[] | undefined> => {
  void params;
  await simulateLatency();
  return mockApi.getStateMetrics();
};

// GET STATE BY ID (single state without metrics)
export const getStateById = async (uId: string): Promise<StateModel | undefined> => {
  await simulateLatency();
  return mockApi.getStateById(uId);
};

// GET STATE METRICS BY USER ID (metrics for all states assigned to a user)
export const getStateMetricsByUserId = async (uId: string): Promise<StateMetricsItem[] | undefined> => {
  await simulateLatency();
  return mockApi.getStateMetricsByUserId(uId);
};
