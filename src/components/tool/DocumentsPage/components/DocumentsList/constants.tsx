export const SNACKBAR_AUTO_APPROVE_BLOCKS_TRANSACTION = 'A document with Enable Auto-Approval set to Yes cannot be a Transaction document. Set Enable Auto-Approval to No first, then enable Transaction.';
export const SNACKBAR_TRANSACTION_BLOCKS_AUTO_APPROVE = 'A Transaction document cannot have Enable Auto-Approval set to Yes. Turn off Transaction first, or keep Enable Auto-Approval as No.';
export const SNACKBAR_AUTO_APPROVAL_STRING_REQUIRED = 'Checklist Slot Match is required when Enable Auto-Approval is turned on.';

export interface EditingDocumentTypeState {
  isTransactionDocument: boolean;
  isComplianceDocument: boolean;
  role: string;
  transactionTaskAssigneeRole: string;
  complianceTaskAssigneeRole: string;
  sla: number;
  excludedStates: string[];
}
