import { useMutation } from '@tanstack/react-query';
import { authService } from '@/services/identity/auth-service';
import type {
  IamCompleteAccountSetupRequest,
  IamCompleteAccountSetupResult,
} from '@/types/iam';

export function useAccountSetupMutation() {
  return useMutation({
    mutationFn: async (
      payload: IamCompleteAccountSetupRequest
    ): Promise<IamCompleteAccountSetupResult> =>
      (await authService.completeAccountSetup(payload)).data,
  });
}
