import { SfError } from '@salesforce/core';

export type PackageInstallFlags = {
  packageVersionId: string;
  installationKey?: string;
  securityType?: string;
  apexCompile?: string;
  upgradeType?: string;
};

export type PackageInstallValues = {
  SubscriberPackageVersionKey: string;
  Password?: string;
  SecurityType?: string;
  ApexCompileType?: string;
  UpgradeType?: string;
};

// Values accepted by "sf package install", and the ones expected by the API
const SECURITY_TYPES = { AllUsers: 'full', AdminsOnly: 'none' };
const UPGRADE_TYPES = { Delete: 'delete-only', DeprecateOnly: 'deprecate-only', Mixed: 'mixed-mode' };
const APEX_COMPILE_TYPES = { all: 'all', package: 'package' };

function convert(flagName: string, value: string | undefined, values: { [name: string]: string }): string | undefined {
  if (value === undefined || value === '') {
    return undefined;
  }
  // Own properties only, so that a value like "toString" is refused
  if (!Object.hasOwn(values, value)) {
    throw new SfError(
      `Expected --${flagName}=${value} to be one of: ${Object.keys(values).join(', ')}`,
      'InvalidFlagValue'
    );
  }
  return values[value];
}

/**
 * Converts the flags of the command to the values of the installation request, the way "sf package install"
 * does it. Values that are not set are left out, so that the defaults of Salesforce apply.
 */
export function getPackageInstallValues(flags: PackageInstallFlags): PackageInstallValues {
  const values: PackageInstallValues = { SubscriberPackageVersionKey: flags.packageVersionId };

  if (flags.installationKey) {
    values.Password = flags.installationKey;
  }

  const securityType = convert('securitytype', flags.securityType, SECURITY_TYPES);
  if (securityType) values.SecurityType = securityType;

  const apexCompileType = convert('apexcompile', flags.apexCompile, APEX_COMPILE_TYPES);
  if (apexCompileType) values.ApexCompileType = apexCompileType;

  const upgradeType = convert('upgrade-type', flags.upgradeType, UPGRADE_TYPES);
  if (upgradeType) values.UpgradeType = upgradeType;

  return values;
}

/**
 * Returns the error messages of an installation that didn't succeed, one per line.
 */
export function getInstallErrors(installRequest: { Errors?: { errors?: Array<{ message: string }> } | null }): string {
  const errors = installRequest.Errors?.errors ?? [];
  return errors.map((error, index) => `${index + 1}) ${error.message}`).join('\n');
}
