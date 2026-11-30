import { httpGet } from '@/lib/http/http-methods';
import { IDENTITY_ENDPOINTS } from '@/lib/react-query/api-endpoint';
import type { UserProfileResponse } from '@/types/auth';

const SERVICE_NAME = 'identity';

export const identityService = {
  // Ticket assignment still depends on this endpoint; IAM listing has no role filter.
  listTechnicians: (): Promise<UserProfileResponse[]> =>
    httpGet<UserProfileResponse[]>(IDENTITY_ENDPOINTS.GET_TECHNICIANS, {
      service: SERVICE_NAME,
    }),
};
