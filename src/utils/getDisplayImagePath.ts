import { VersionPageModel } from '../models/VersionPageModel';
import { DocumentVersionModel } from '../models/DocumentVersionModel';

export const getDisplayImagePath = (page: Pick<VersionPageModel, 'blankdocumentImagePath' | 'actualdocumentImagePath'>, version?: Pick<DocumentVersionModel, 'isAiTrainedVersion'>): string => (version?.isAiTrainedVersion ? page.actualdocumentImagePath : page.blankdocumentImagePath);
