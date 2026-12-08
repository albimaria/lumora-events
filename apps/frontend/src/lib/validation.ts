/** Same rules as the backend ChangePasswordDto, so the admin sees problems before submitting. */
export function passwordProblems(pw: string) {
  const p: string[] = [];
  if (pw.length < 10) p.push('at least 10 characters');
  if (!/[a-z]/.test(pw)) p.push('a lowercase letter');
  if (!/[A-Z]/.test(pw)) p.push('an uppercase letter');
  if (!/\d/.test(pw)) p.push('a number');
  if (!/[^A-Za-z0-9]/.test(pw)) p.push('a symbol');
  return p;
}
