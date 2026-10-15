import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';
import { DocumentTypesModel } from '../../models/DocumentTypesModel';

export const getAllPdfDocumentTypesByStateUId = async (reqObj: {
  page: number;
  pageSize: number;
  Searchquery: string;
  status?: string;
  /** When true, backend returns only document types flagged as auto-approved. Defaults to false. */
  AutoApprovedOnly?: boolean;
  /** When true, backend returns all document types in a single page (no of pages = 1). Defaults to false. */
  fetchAll?: boolean;
  filter: {
    uId: string;
  };
}): Promise<DocumentTypesModel[] & { documents?: DocumentTypesModel[]; data?: DocumentTypesModel[]; totalCount?: number; total?: number }> => {
  await simulateLatency();
  return mockApi.getAllPdfDocumentTypesByStateUId(reqObj);
};

export const getPdfDocumentTypeById = async (documentTypeId: string): Promise<DocumentTypesModel> => {
  await simulateLatency();
  return mockApi.getPdfDocumentTypeById(documentTypeId) as DocumentTypesModel;
};
