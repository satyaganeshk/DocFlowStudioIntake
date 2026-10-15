import { useEffect, useRef, useState } from 'react';
import { useGlobalStore } from '../store/useStore';
import { useSnackbar } from '../components/ui/SnackbarProvider';
import { getAllTaskCenterRoles } from '../functions/roleFunctions/getAllTaskCenterRoles';

export interface TaskCenterRoleOption {
  value: string;
  label: string;
}

export const useTaskCenterRoles = () => {
  const userFromApi = useGlobalStore((state) => state.userFromApi);
  const { showSnackbar } = useSnackbar();
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [data, setData] = useState<TaskCenterRoleOption[]>([]);
  const hasFetched = useRef<boolean>(false);

  useEffect(() => {
    if (!userFromApi || hasFetched.current) return;
    hasFetched.current = true;

    const fetchTaskCenterRoles = async () => {
      try {
        const roles = await getAllTaskCenterRoles();
        if (roles && Array.isArray(roles)) {
          // Use readOnlyName as value (for backend) and name as label (for display)
          setData(
            roles.map((role: { name: string; readOnlyName: string }) => ({
              value: role.readOnlyName || role.name,
              label: role.name,
            }))
          );
        }
      } catch (error) {
        console.error('Error fetching task center roles:', error);
        showSnackbar('Failed to load task center roles', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    fetchTaskCenterRoles();
  }, [userFromApi, showSnackbar]);

  return { data, isLoading };
};
