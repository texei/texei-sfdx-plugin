/**
 * Returns the number of each package, used to find its installation key: its position in the list of
 * packages, starting at 1. A package listed several times keeps the number of its first position.
 *
 * The number doesn't depend on what is already installed in the org, so that the same keys can be used
 * whatever the org contains.
 */
export function getPackageNumbers(packageVersionIds: string[]): Map<string, number> {
  const packageNumbers = new Map<string, number>();
  for (const packageVersionId of packageVersionIds) {
    if (!packageNumbers.has(packageVersionId)) {
      packageNumbers.set(packageVersionId, packageNumbers.size + 1);
    }
  }

  return packageNumbers;
}
