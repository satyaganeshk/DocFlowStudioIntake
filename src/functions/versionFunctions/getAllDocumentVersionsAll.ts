import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { DocumentVersionModel } from '../../models/DocumentVersionModel';

/** Request body for getAllDocumentVersions */
export interface GetAllDocumentVersionsPayload {
  stateUIDs?: string[];
  DocumentType?: string;
  status?: string[];
  userUId?: string[];
  page?: number;
  pageSize?: number;
  searchQuery?: string;
}

/** Response shape when pagination is used */
export interface GetAllDocumentVersionsResponse {
  data: DocumentVersionModel[];
  totalCount?: number;
  page?: number;
  pageSize?: number;
  filters?: {
    stateUIDs?: string[];
    DocumentType?: string;
    status?: string[];
    userUId?: string[];
    page?: number;
    pageSize?: number;
    searchQuery?: string;
  };
}

export const getAllDocumentVersionsAll = async (payload: GetAllDocumentVersionsPayload): Promise<GetAllDocumentVersionsResponse | undefined> => {
  await simulateLatency();
  return mockApi.getAllDocumentVersionsAll(payload);
};
