/**
 * Splits a list of object names. PowerShell can replace the commas with spaces when the list isn't
 * in quotes, so both separators are accepted.
 */
export function parseObjectNames(text: string): string[] {
  return text.split(/[\s,]+/).filter((name) => name !== '');
}
