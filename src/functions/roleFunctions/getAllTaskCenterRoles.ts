import * as mockApi from '../../mockData/mockDb';
import { simulateLatency } from '../../mockData/utils';

export const getAllTaskCenterRoles = async () => {
  await simulateLatency();
  const roles = mockApi.getAllTaskCenterRoles();
  sessionStorage.setItem('taskCenterRoles', JSON.stringify(Object.fromEntries(roles.map((r) => [r.readOnlyName, r.name]))));
  return roles;
};

// Helper function to get role display name from read-only name
export const getRoleDisplayName = (readOnlyName: string): string => {
  const storedRoles = sessionStorage.getItem('taskCenterRoles');
  if (storedRoles) {
    const roleMap = JSON.parse(storedRoles);
    return roleMap[readOnlyName] || readOnlyName;
  }
  return readOnlyName;
};

// Helper function to get read-only name from display name
export const getRoleReadOnlyName = (displayName: string): string => {
  const storedRoles = sessionStorage.getItem('taskCenterRoles');
  if (storedRoles) {
    const roleMap = JSON.parse(storedRoles);
    // Find the key (read-only name) for the given display name
    for (const [readOnlyName, name] of Object.entries(roleMap)) {
      if (name === displayName) {
        return readOnlyName;
      }
    }
  }
  return displayName;
};

// Helper function to check if a string is a read-only name (contains underscore)
export const isReadOnlyName = (roleName: string): boolean => {
  return roleName.includes('_');
};
