import type { IamRoleCode } from '@/types/iam';

const ROLE_NAME_MAP: Record<IamRoleCode, string> = {
  IT_ADMIN: 'Administrator',
  TECHNICIAN: 'Technician',
  OPERATOR: 'Operator',
};

/**
 * Chuyển đổi một mã vai trò IAM đơn lẻ thành tên hiển thị rút gọn
 */
export function getRoleName(roleCode: IamRoleCode | undefined): string {
  if (!roleCode) return 'N/A';
  return ROLE_NAME_MAP[roleCode] ?? roleCode.replace(/_/g, ' ');
}

/**
 * Chuyển đổi một mảng các mã vai trò thành mảng các tên hiển thị rút gọn
 */
export function formatRoleCodes(roleCodes: IamRoleCode[]): string[] {
  if (!Array.isArray(roleCodes)) return [];
  return roleCodes.map((code) => getRoleName(code));
}

/**
 * Chuyển mảng thành một chuỗi nối nhau bằng dấu phẩy
 * Ví dụ: ["IT_ADMIN", "TECHNICIAN"] -> "Administrator, Technician"
 */
export function formatRoleCodesToLabel(
  roleCodes: IamRoleCode[],
  separator = ', '
): string {
  return formatRoleCodes(roleCodes).join(separator);
}
