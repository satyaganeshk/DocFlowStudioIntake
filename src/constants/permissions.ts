import type { PermissionModel } from '../models/UserModel';

/**
 * Permission Action Constants
 *
 * Central registry of all permission actions used throughout the application.
 * These constants ensure consistency when checking permissions and configuring roles.
 */

export const PERMISSIONS = {
  /** Access all states (vs only assigned states) */
  ACCESS_ALL_STATES: 'accessAllStates',

  /** Modify GPT model selection in documents */
  MODIFY_MODEL: 'modifyModel',

  /** Add custom prompts to documents */
  CUSTOM_PROMPT: 'customPrompt',

  /** View all escalations across the system */
  ALL_ESCALATIONS: 'allEscalations',

  /** Manage users (invite, edit, delete) */
  USER_MANAGEMENT: 'userManagement',

  /** Manage state access assignments for users */
  STATE_ACCESS_MANAGEMENT: 'stateAccessManagement',

  /** Access training-related features and assigned states/escalations */
  TRAINING_ACCESS: 'trainingAccess',

  /** Access sync data button for syncing documents */
  SYNC_BUTTON: 'syncButton',

  /** Access publish sync dashboard */
  SYNC_DASHBOARD: 'syncDashboard',

  /** Modify system prompts */
  MODIFY_PROMPT: 'modifyPrompt',

  /** Manage transaction fields configuration */
  TRANSACTION_FIELDS: 'transactionfeilds', // Note: keeping original spelling for consistency

  /** Manage role permissions (access Role Management tab) */
  ROLE_MANAGEMENT: 'roleManagement',

  /** Admin access - master permission that grants all other permissions */
  ADMIN_ACCESS: 'adminAccess',

  /** Delete validation rules */
  DELETE_VALIDATION_RULE: 'deleteValidationRule',

  /** View transaction field mapping */
  VIEW_TRX_FIELD_MAPPING: 'viewTRXFeildMapping',

  /** Override restrictions */
  OVERRIDE_RESTRICTIONS: 'overrideRestrictions',

  /** can see the timer  */
  CAN_SEE_TIMER: 'canSeeTimer',

  /** Add New Document Type (for now only manager can add new document type) */
  ADD_NEW_DOCUMENT_TYPE: 'addNewDocumentType',

  /** Can Auto Approve */
  CAN_TOGGLE_AUTO_APPROVE: 'canToggleAutoApprove',

  /** Draw a cropped region on the page image and attach it to a validation rule */
  CAN_CROP_THE_IMAGE: 'canCropTheImage',

  /** Is Transaction Trainer */
  IS_TRANSACTION_TRAINER: 'isTransactionTrainer', // for transaction documents

  /** Is Compliance Trainer */
  IS_COMPLIANCE_TRAINER: 'isComplianceTrainer',

  /** Has Document Training Board Access */
  IS_DOCUMENT_TRAINER: 'documentTrainingBoardAccess',
  /** Pull Document From Production */
  PUSH_DOCUMENT_TO_LOWER_ENV: 'pushDocumentToLowerEnv',

  /** Add New Permission */
} as const;

/**
 * Permission metadata including display names and descriptions
 */
export interface PermissionMetadata {
  action: string;
  displayName: string;
  description: string;
  category: 'access' | 'management' | 'content' | 'system';
}

export const PERMISSION_METADATA: PermissionMetadata[] = [
  {
    action: PERMISSIONS.ACCESS_ALL_STATES,
    displayName: 'Access All States',
    description: 'View and access all states in the system instead of only assigned states.',
    category: 'access',
  },
  {
    action: PERMISSIONS.MODIFY_MODEL,
    displayName: 'Modify GPT Model',
    description: 'Change or configure the GPT model used for document processing.',
    category: 'content',
  },
  {
    action: PERMISSIONS.CUSTOM_PROMPT,
    displayName: 'Add Custom Prompt',
    description: 'Create, manage, and use custom prompts for document processing.',
    category: 'content',
  },
  {
    action: PERMISSIONS.ALL_ESCALATIONS,
    displayName: 'View All Escalations',
    description: 'View all escalations across the entire system.',
    category: 'access',
  },
  {
    action: PERMISSIONS.USER_MANAGEMENT,
    displayName: 'User Management',
    description: 'Manage users by inviting, editing roles, assigning states, and removing users.',
    category: 'management',
  },
  {
    action: PERMISSIONS.STATE_ACCESS_MANAGEMENT,
    displayName: 'State Access Management',
    description: 'Manage user access to states and maintain state configurations.',
    category: 'management',
  },
  {
    action: PERMISSIONS.TRAINING_ACCESS,
    displayName: 'Training Access',
    description: 'Access training features and view assigned states and escalations.',
    category: 'access',
  },
  {
    action: PERMISSIONS.SYNC_BUTTON,
    displayName: 'Sync Button Access',
    description: 'Use the sync button to publish or synchronize documents.',
    category: 'content',
  },
  {
    action: PERMISSIONS.SYNC_DASHBOARD,
    displayName: 'Sync Dashboard Access',
    description: 'Access the sync dashboard to monitor and manage deployments.',
    category: 'system',
  },
  {
    action: PERMISSIONS.MODIFY_PROMPT,
    displayName: 'Modify Prompts',
    description: 'Edit, update, and manage system-level prompts.',
    category: 'system',
  },
  {
    action: PERMISSIONS.TRANSACTION_FIELDS,
    displayName: 'Transaction Fields',
    description: 'Configure and manage transaction field definitions.',
    category: 'system',
  },
  {
    action: PERMISSIONS.ROLE_MANAGEMENT,
    displayName: 'Role Management',
    description: 'Create, edit, and manage roles along with their assigned permissions.',
    category: 'management',
  },
  {
    action: PERMISSIONS.ADMIN_ACCESS,
    displayName: 'Admin Access',
    description: 'Provides full system access and automatically grants all permissions.',
    category: 'system',
  },
  {
    action: PERMISSIONS.DELETE_VALIDATION_RULE,
    displayName: 'Delete Validation Rule',
    description: 'Remove validation rules from the rule editor.',
    category: 'management',
  },
  {
    action: PERMISSIONS.VIEW_TRX_FIELD_MAPPING,
    displayName: 'View Transaction Field Mapping',
    description: 'View and review transaction field mapping configurations.',
    category: 'content',
  },
  {
    action: PERMISSIONS.OVERRIDE_RESTRICTIONS,
    displayName: 'Override Restrictions',
    description: 'Override restrictions for the system.',
    category: 'system',
  },
  {
    action: PERMISSIONS.CAN_SEE_TIMER,
    displayName: 'Can See Timer',
    description: 'Can see the timer for the test validation.',
    category: 'content',
  },
  {
    action: PERMISSIONS.ADD_NEW_DOCUMENT_TYPE,
    displayName: 'Add New Document Type',
    description: 'Add new document type for the system.',
    category: 'management',
  },
  {
    action: PERMISSIONS.IS_TRANSACTION_TRAINER,
    displayName: 'Is Transaction Trainer',
    description: 'Is a transaction trainer.',
    category: 'content',
  },
  {
    action: PERMISSIONS.IS_COMPLIANCE_TRAINER,
    displayName: 'Is Compliance Trainer',
    description: 'Is a compliance trainer.',
    category: 'content',
  },
  {
    action: PERMISSIONS.IS_DOCUMENT_TRAINER,
    displayName: 'Has Document Training Board Access',
    description: 'Has access to the document training board and related features.',
    category: 'content',
  },
  {
    action: PERMISSIONS.PUSH_DOCUMENT_TO_LOWER_ENV,
    displayName: 'Push Document To Lower Env',
    description: 'Push document to lower environment.',
    category: 'management',
  },
  {
    action: PERMISSIONS.CAN_TOGGLE_AUTO_APPROVE,
    displayName: 'Can Toggle Auto Approve',
    description: 'Can toggle auto approve for a document.',
    category: 'management',
  },
  {
    action: PERMISSIONS.CAN_CROP_THE_IMAGE,
    displayName: 'Can Crop The Image',
    description: 'Draw a cropped region on the page image and attach it to a validation rule.',
    category: 'content',
  },
];

/**
 * Get permission metadata by action
 */
export const getPermissionMetadata = (action: string): PermissionMetadata | undefined => {
  return PERMISSION_METADATA.find((p) => p.action === action);
};

/**
 * Ensure roles always include the full permission catalog.
 * Missing permissions are added as disabled so they are visible/editable in UI.
 */
export const buildPermissionCatalog = (existingPermissions: PermissionModel[] = []): PermissionModel[] => {
  const byAction = new Map(existingPermissions.map((permission) => [permission.action, permission]));

  const normalized = PERMISSION_METADATA.map((metadata) => {
    const existing = byAction.get(metadata.action);
    return {
      action: metadata.action,
      displayName: existing?.displayName || metadata.displayName,
      allowed: existing?.allowed ?? false,
      stateUId: existing?.stateUId || '',
    };
  });

  // Preserve any backend/custom permissions not yet registered in PERMISSION_METADATA
  const customPermissions = existingPermissions.filter((permission) => !PERMISSION_METADATA.some((metadata) => metadata.action === permission.action));

  return [...normalized, ...customPermissions];
};
