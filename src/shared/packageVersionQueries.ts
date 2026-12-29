export type PackageVersionRequest = {
  packageId: string;
  // major.minor.patch.build, where build can be a number, LATEST or RELEASED
  versionNumber: string;
  namespaces?: string[] | null;
  // branch attribute of the dependency in sfdx-project.json
  dependencyBranch?: string;
  // --branch flag of the command
  flagBranch?: string;
};

export type PackageVersionQuery = {
  query: string;
  // Set when the query is not the first choice, to tell the user why its result is used
  fallback?: 'noBranch' | 'anyBranch';
  branch?: string;
};

const quote = (value: string): string => `'${value.replace(/\\/g, '\\\\').replace(/'/g, "\\'")}'`;

/**
 * Returns the queries to run on the Dev Hub to find the version of a dependency, by order of preference:
 * the first one returning a version wins.
 *
 * Branches are handled like the Salesforce CLI does when creating a package version, so that the version
 * installed is the one the package is built against:
 * - the branch of the dependency is used first, then the --branch flag
 * - without a branch, only versions without a branch are looked at
 * - with the --branch flag and LATEST, versions without a branch are used if there is none on the branch
 * - RELEASED ignores branches
 *
 * One difference: without any branch, versions of all branches are used if there is none without a branch.
 * This is what the command always did, and projects having all their versions on branches rely on it.
 */
export function getPackageVersionQueries(request: PackageVersionRequest): PackageVersionQuery[] {
  const [major, minor, patch, build] = request.versionNumber.split('.');

  let base = 'Select SubscriberPackageVersionId, IsPasswordProtected, IsReleased, Package2.NamespacePrefix ';
  base += 'from Package2Version ';
  base += `where Package2Id=${quote(
    request.packageId
  )} and MajorVersion=${major} and MinorVersion=${minor} and PatchVersion=${patch} and IsDeprecated = false `;

  if (request.namespaces != null) {
    base += `and Package2.NamespacePrefix IN (${request.namespaces.map(quote).join(',')}) `;
  }

  const order = 'ORDER BY BuildNumber DESC Limit 1';

  if (build === 'RELEASED') {
    return [{ query: `${base}and IsReleased=true ${order}` }];
  }

  // If Build Number isn't set to LATEST, look for the exact Package Version
  if (build !== 'LATEST') {
    base += `and BuildNumber=${build} `;
  }

  const dependencyBranch = request.dependencyBranch?.trim() || undefined;
  const flagBranch = request.flagBranch?.trim() || undefined;
  const branch = dependencyBranch ?? flagBranch;

  if (branch) {
    const queries: PackageVersionQuery[] = [{ query: `${base}and Branch=${quote(branch)} ${order}`, branch }];
    // The flag applies to all dependencies, and some of them may have no version on this branch
    if (!dependencyBranch && build === 'LATEST') {
      queries.push({ query: `${base}and Branch=null ${order}`, fallback: 'noBranch', branch });
    }
    return queries;
  }

  return [{ query: `${base}and Branch=null ${order}` }, { query: `${base}${order}`, fallback: 'anyBranch' }];
}
