/**
 * One quoted CSV cell. Excel and Google Sheets run text that starts with = + - @ as a formula, so
 * a guest "name" could leak data when the file is opened. A leading ' keeps it as text.
 * Numbers and phone numbers are left alone.
 */
export function csvCell(val: string | number | undefined) {
  let s = String(val ?? "");
  if (/^[\s]*[=+\-@]|^[\t\r\n]/.test(s) && !/^[+-]?[\d\s().-]+$/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}
