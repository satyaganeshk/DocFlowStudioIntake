import { useEffect, useRef, useState } from 'react';
import { getPages } from '../functions/pageFunctions/getPageById';
import { VersionPageModel } from '../models/VersionPageModel';

export const usePages = (pdfDocumentUId: string, stateUId: string) => {
  const [data, setData] = useState<VersionPageModel[] | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const latestRequestRef = useRef<number>(0);

  const refetch = () => {
    setIsLoading(true);
    setError(false);
    const requestId = ++latestRequestRef.current;
    getPages(pdfDocumentUId, stateUId).then((fetchedPages) => {
      if (requestId !== latestRequestRef.current) return;
      if (fetchedPages) {
        setData(fetchedPages);
      } else {
        setError(true);
      }
      setIsLoading(false);
    });
  };

  useEffect(() => {
    refetch();
  }, [pdfDocumentUId, stateUId]);

  return { data, isLoading, error, refetch };
};
