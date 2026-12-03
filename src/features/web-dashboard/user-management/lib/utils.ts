export function formatIamCode(code: string): string {
  return code
    .split(/[_:]/)
    .map((part) => part.charAt(0) + part.slice(1).toLowerCase())
    .join(' ');
}
