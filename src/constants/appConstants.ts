export class AppConstants {
  static readonly UserStatus = {
    active: 'Active',
    inactive: 'Inactive',
  };

  static readonly Upload = {
    maxFileSizeMb: 20,
  };

  static get maxUploadFileSizeBytes(): number {
    return AppConstants.Upload.maxFileSizeMb * 1024 * 1024;
  }
}

