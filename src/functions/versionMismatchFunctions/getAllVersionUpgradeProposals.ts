import { useEffect, useRef, useState } from 'react';
import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { EnrichedVersionUpgradeProposalModel } from '../../models/VersionUpgradeProposalModel';

export const getAllVersionUpgradeProposalsByState = async (stateUId: string): Promise<EnrichedVersionUpgradeProposalModel[] | null> => {
  await simulateLatency();
  return mockApi.getAllVersionUpgradeProposalsByState(stateUId);
};

export const useAllVersionUpgradeProposals = (stateUId?: string) => {
  const [data, setData] = useState<EnrichedVersionUpgradeProposalModel[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const latestRequestRef = useRef<number>(0);

  const refetch = () => {
    if (!stateUId) return;
    const requestId = ++latestRequestRef.current;
    getAllVersionUpgradeProposalsByState(stateUId).then((proposals) => {
      if (requestId !== latestRequestRef.current) return;
      if (proposals) setData(proposals);
      setIsLoading(false);
    });
  };

  useEffect(() => {
    setIsLoading(true);
    refetch();
  }, [stateUId]);

  return { data, refetch, isLoading };
};
