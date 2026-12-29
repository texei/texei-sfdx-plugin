/* eslint-disable no-prototype-builtins */
/* eslint-disable @typescript-eslint/prefer-optional-chain */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/restrict-template-expressions */

/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable complexity */
/* eslint-disable no-await-in-loop */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  SfCommand,
  Flags,
  orgApiVersionFlagWithDeprecations,
  requiredOrgFlagWithDeprecations,
  optionalHubFlagWithDeprecations,
  loglevel,
} from '@salesforce/sf-plugins-core';
import { ux } from '@oclif/core';
import { JsonArray, JsonMap } from '@salesforce/ts-types';
import { Connection, Lifecycle, Messages, SfProjectJson, SfError } from '@salesforce/core';
import { Duration } from '@salesforce/kit';
import { PackageEvents, PackageInstallCreateRequest, SubscriberPackageVersion } from '@salesforce/packaging';
import { getInstallErrors, getPackageInstallValues } from '../../../../shared/packageInstallRequest.js';
import { getPackageNumbers } from '../../../../shared/installationKeys.js';
import { getPackageVersionQueries } from '../../../../shared/packageVersionQueries.js';

const packageIdPrefix = '0Ho';
const packageVersionIdPrefix = '04t';
const packageAliasesMap = [];
const defaultWait = 10;

// Initialize Messages with the current plugin directory
Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);

// Load the specific messages for this file. Messages from @salesforce/command, @salesforce/core,
// or any library that is using the messages framework can also be loaded this way.
const messages = Messages.loadMessages('texei-sfdx-plugin', 'package.dependencies.install');

export type PackageDependenciesInstallResult = {
  message: { installedPackages: object };
};

export default class Install extends SfCommand<PackageDependenciesInstallResult> {
  public static readonly summary = messages.getMessage('summary');

  public static readonly examples = [
    '$ sf texei package dependencies install --target-org MyScratchOrg --target-dev-hub MyDevHub -k "1:MyPackage1Key 2: 3:MyPackage3Key" -b "DEV"',
    '$ sf texei package dependencies install --target-org MyScratchOrg --target-dev-hub MyDevHub --packages core -k "2:KeyOfTheSecondDependencyOfCore"',
  ];

  public static readonly requiresProject = true;

  public static readonly flags = {
    'target-org': requiredOrgFlagWithDeprecations,
    'target-dev-hub': optionalHubFlagWithDeprecations,
    'api-version': orgApiVersionFlagWithDeprecations,
    installationkeys: Flags.string({
      char: 'k',
      summary: messages.getMessage('flags.installationkeys.summary'),
      description: messages.getMessage('flags.installationkeys.description'),
      required: false,
    }),
    branch: Flags.string({
      char: 'b',
      summary: messages.getMessage('flags.branch.summary'),
      description: messages.getMessage('flags.branch.description'),
      required: false,
    }),
    packages: Flags.string({ char: 'p', summary: messages.getMessage('flags.packages.summary'), required: false }),
    securitytype: Flags.string({
      char: 's',
      summary: messages.getMessage('flags.securitytype.summary'),
      required: false,
    }),
    namespaces: Flags.string({ char: 'n', summary: messages.getMessage('flags.namespaces.summary'), required: false }),
    wait: Flags.integer({ char: 'w', summary: messages.getMessage('flags.wait.summary'), required: false }),
    noprompt: Flags.boolean({ char: 'r', summary: messages.getMessage('flags.noprompt.summary'), required: false }),
    apexcompile: Flags.string({
      char: 'a',
      summary: messages.getMessage('flags.apexcompile.summary'),
      required: false,
    }),
    'upgrade-type': Flags.string({
      char: 't',
      summary: messages.getMessage('flags.upgrade-type.summary'),
      required: false,
    }),
    // loglevel is a no-op, but this flag is added to avoid breaking scripts and warn users who are using it
    loglevel,
  };

  public async run(): Promise<PackageDependenciesInstallResult> {
    const { flags } = await this.parse(Install);

    const result = { installedPackages: {} };

    const options = SfProjectJson.getDefaultOptions();
    const project = await SfProjectJson.create(options);

    if (flags.packages != null) {
      this.log('Filtering by packages: ' + flags.packages);
    }

    if (flags.namespaces != null) {
      this.log('Filtering by namespaces: ' + flags.namespaces);
    }

    // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
    const packageAliases = project.get('packageAliases') || {};
    if (typeof packageAliases !== 'undefined') {
      Object.entries(packageAliases).forEach(([key, value]) => {
        packageAliasesMap[key] = value;
      });
    }

    // Getting Package
    const packagesToInstall = [];

    const packageDirectories = (project.get('packageDirectories') as JsonArray) || [];
    const packages = new Set();
    if (flags.packages) {
      for (const pkg of flags.packages.split(',')) {
        packages.add(pkg.trim());
      }
    }

    // see if no filter is true
    const packagesNoFilter = flags.packages == null;

    this.spinner.start('Resolving dependencies', undefined, { stdout: true });

    for (let packageDirectory of packageDirectories) {
      packageDirectory = packageDirectory as JsonMap;
      const packageName =
        packageDirectory.package && packageDirectory.package.toString() ? packageDirectory.package.toString() : '';

      // If the package is found, or if there isn't any package filtering
      if (packages.has(packageName) || packagesNoFilter) {
        // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing
        const dependencies = packageDirectory.dependencies || [];

        // TODO: Move all labels to message

        if (dependencies && dependencies[0] !== undefined) {
          this.log(`Package dependencies found for package directory ${packageDirectory.path}`);
          for (const dependency of dependencies as JsonArray) {
            const packageInfo = {} as JsonMap;

            const dependencyInfo = dependency as JsonMap;
            const dependentPackage: string = (
              dependencyInfo.packageId != null ? dependencyInfo.packageId : dependencyInfo.package
            ) as string;
            const versionNumber: string = dependencyInfo.versionNumber as string;
            const namespaces = flags.namespaces !== undefined ? flags.namespaces.split(',') : null;

            if (dependentPackage == null) {
              throw Error('Dependent package version unknow error.');
            }

            packageInfo.dependentPackage = dependentPackage;
            packageInfo.versionNumber = versionNumber;
            const packageVersionId = await this.getPackageVersionId(
              dependentPackage,
              versionNumber,
              namespaces,
              flags,
              dependencyInfo.branch as string | undefined
            );
            if (packageVersionId != null) {
              packageInfo.packageVersionId = packageVersionId;
              // @ts-ignore: TODO: working code, but look at TS warning
              packagesToInstall.push(packageInfo);
              this.log(
                `    ${packageInfo.packageVersionId} : ${packageInfo.dependentPackage}${
                  packageInfo.versionNumber === undefined ? '' : ' ' + packageInfo.versionNumber
                }`
              );
            }
          }
        } else {
          this.log(`No dependencies found for package directory ${packageDirectory.path}`);
        }

        // Removing package from packages flag list --> Used later to log if one of them wasn't found

        if (packages && packages.has(packageName)) {
          packages.delete(packageName);
        }
      }
    }

    // In case one package wasn't found when filtering by packages
    if (packages && packages.size > 0) {
      this.log('Following packages were used in the --packages flag but were not found in the packageDirectories:');

      for (const packageName of packages) {
        this.log(`    ${packageName}`);
      }
    }

    this.spinner.stop('Done.');

    if (packagesToInstall.length > 0) {
      // Installing Packages

      // Checking previously installed packages
      this.debug('DEBUG looking for already installed packages');
      const conn = flags['target-org'].getConnection(flags['api-version']);
      const installedPackagesQuery = 'Select SubscriberPackageVersionId from InstalledSubscriberPackage';
      const installedPackageIds = (await conn.tooling.query(installedPackagesQuery)).records.map(
        (x) => x.SubscriberPackageVersionId
      );

      // Getting Installation Key(s)
      let installationKeysString: string = flags.installationkeys as string;
      const installationKeys = {};
      if (installationKeysString) {
        installationKeysString = installationKeysString.trim();
        const installationKeysSplit = installationKeysString.split(' ');

        // Format is 1: 2: 3: ... need to remove these
        for (const installationKey of installationKeysSplit) {
          const key = installationKey.slice(0, installationKey.indexOf(':'));
          const password = installationKey.slice(installationKey.indexOf(':') + 1);

          if (!key) {
            // Format is not correct, throw an error
            throw new SfError(
              'Installation keys should have this format: "1:MyPackage1Key 2: 3:MyPackage3Key", where each number is the position of the package among the ones installed by the command'
            );
          }
          if (installationKeys[key]) {
            // Don't assume last overrides
            throw new SfError('key already exists: ' + key);
          } else {
            // Keys don't have to be in a specific order and packages without keys don't require it specifed
            installationKeys[key] = password;
          }
        }
      }
      this.log('\n');

      // The number of a package doesn't depend on the ones skipped because they are already installed
      const packageNumbers = getPackageNumbers(
        // @ts-ignore: TODO: working code, but look at TS warning
        packagesToInstall.map((packageInfo) => packageInfo.packageVersionId as string)
      );

      for (let packageInfo of packagesToInstall) {
        // @ts-ignore: TODO: working code, but look at TS warning
        packageInfo = packageInfo as JsonMap;
        if (
          // @ts-ignore: TODO: working code, but look at TS warning
          result.installedPackages.hasOwnProperty(packageInfo.packageVersionId) || // @ts-ignore: TODO: working code, but look at TS warning
          installedPackageIds.includes(packageInfo.packageVersionId)
        ) {
          // @ts-ignore: TODO: working code, but look at TS warning
          this.log(`PackageVersionId ${packageInfo.packageVersionId} already installed. Skipping...`);
          continue;
        }

        // @ts-ignore: TODO: working code, but look at TS warning
        const packageVersionId = packageInfo.packageVersionId as string;
        // @ts-ignore: TODO: working code, but look at TS warning
        const installationKey = installationKeys[packageNumbers.get(packageVersionId)] as string | undefined;

        // INSTALL PACKAGE
        this.log(
          // @ts-ignore: TODO: working code, but look at TS warning
          `Installing package ${packageVersionId} : ${packageInfo.dependentPackage}${
            // @ts-ignore: TODO: working code, but look at TS warning
            packageInfo.versionNumber === undefined ? '' : ' ' + packageInfo.versionNumber
          }`
        );
        await this.installPackage(conn, packageVersionId, installationKey, flags);

        this.log('\n');

        // @ts-ignore: TODO: working code, but look at TS warning
        result.installedPackages[packageInfo.packageVersionId] = packageInfo;
      }
    }

    return { message: result };
  }

  /**
   * Installs a package version and waits for the end of the installation, like "sf package install" does,
   * with the same library. The installation key never leaves the process.
   */
  private async installPackage(
    connection: Connection,
    packageVersionId: string,
    installationKey: string | undefined,
    flags
  ): Promise<void> {
    const wait = Duration.minutes(flags.wait != null ? flags.wait : defaultWait);
    const request = getPackageInstallValues({
      packageVersionId,
      installationKey,
      securityType: flags.securitytype,
      apexCompile: flags.apexcompile,
      upgradeType: flags['upgrade-type'],
    }) as PackageInstallCreateRequest;

    const subscriberPackageVersion = new SubscriberPackageVersion({
      connection,
      aliasOrId: packageVersionId,
      password: installationKey,
    });

    const lifecycle = Lifecycle.getInstance();
    // eslint-disable-next-line @typescript-eslint/require-await
    lifecycle.on(PackageEvents.install.warning, async (warning: string) => {
      this.warn(warning);
    });
    // The status is only displayed by the animated spinner, which updates its line. Outside of a terminal
    // (CI job, output written to a file), each status would be written on the same line as the next message
    if (ux.action.type === 'spinner') {
      // eslint-disable-next-line @typescript-eslint/require-await
      lifecycle.on(PackageEvents.install.status, async (installRequest: { Status: string }) => {
        if (this.spinner.status !== installRequest.Status) {
          this.spinner.status = installRequest.Status;
        }
      });
    }

    try {
      // A version that was just created can take a few minutes to be available in the org
      this.spinner.start(messages.getMessage('info.waitingForPublish'), undefined, { stdout: true });
      await subscriberPackageVersion.waitForPublish({
        publishTimeout: wait,
        publishFrequency: Duration.seconds(10),
        installationKey,
      });
      this.spinner.stop();

      // Same confirmations as "sf package install", skipped with --noprompt
      if (
        flags['upgrade-type'] === 'Delete' &&
        !flags.noprompt &&
        (await subscriberPackageVersion.getPackageType()) === 'Unlocked' &&
        !(await this.confirm({ message: messages.getMessage('prompt.upgradeTypeDelete') }))
      ) {
        throw new SfError(messages.getMessage('error.upgradeTypeDenied'), 'UpgradeTypeDenied');
      }

      const externalSites = await subscriberPackageVersion.getExternalSites();
      if (
        externalSites &&
        (flags.noprompt ||
          (await this.confirm({
            message: messages.getMessage('prompt.enableExternalSites', [externalSites.join('\n')]),
          })))
      ) {
        request.EnableRss = true;
      }

      this.spinner.start(messages.getMessage('info.installing'), undefined, { stdout: true });
      let installRequest;
      try {
        installRequest = await subscriberPackageVersion.install(request, {
          pollingTimeout: wait,
          pollingFrequency: Duration.seconds(5),
        });
      } catch (error) {
        if (error instanceof SfError && error.name === 'PackageInstallTimeout') {
          // The installation goes on in the org, but the following packages may need this one
          throw new SfError(
            messages.getMessage('error.installTimeout', [packageVersionId, wait.minutes]),
            'PackageInstallTimeout',
            [messages.getMessage('error.installTimeout.action')]
          );
        }
        throw error;
      }

      if (installRequest.Status !== 'SUCCESS') {
        throw new SfError(
          messages.getMessage('error.installFailed', [
            packageVersionId,
            installRequest.Status,
            getInstallErrors(installRequest),
          ]),
          'PackageInstallError'
        );
      }
      this.spinner.stop('Done.');
    } catch (error) {
      this.spinner.stop('Failed.');
      throw error;
    } finally {
      // Otherwise they would also be called for the next package
      lifecycle.removeAllListeners(PackageEvents.install.warning);
      lifecycle.removeAllListeners(PackageEvents.install.status);
    }
  }

  private async getPackageVersionId(name: string, version: string, namespaces, flags, dependencyBranch?: string) {
    let packageId = null;
    // Keeping original name so that it can be used in error message if needed
    let packageName = name;

    // TODO: Some stuff are duplicated here, some code don't need to be executed for every package
    // First look if it's an alias
    if (typeof packageAliasesMap[packageName] !== 'undefined') {
      packageName = packageAliasesMap[packageName];
    }

    if (packageName.startsWith(packageVersionIdPrefix)) {
      // Package2VersionId is set directly
      // @ts-ignore: TODO: working code, but look at TS warning
      packageId = packageName;
    } else if (packageName.startsWith(packageIdPrefix)) {
      // Get Package version id from package + versionNumber
      const queries = getPackageVersionQueries({
        packageId: packageName,
        versionNumber: version,
        namespaces,
        dependencyBranch,
        flagBranch: flags.branch,
      });

      // Query DevHub to get the expected Package2Version
      // Check there is a DevHub
      if (flags['target-dev-hub'] !== undefined) {
        const connDevHub = flags['target-dev-hub'].getConnection(flags['api-version']);
        // Queries are sorted by preference: the first one returning a version wins
        for (const { query, fallback, branch } of queries) {
          const resultPackageId = await connDevHub.tooling.query(query);

          if (resultPackageId.records.length > 0) {
            packageId = resultPackageId.records[0].SubscriberPackageVersionId;

            if (fallback === 'noBranch') {
              this.log(messages.getMessage('info.noVersionOnBranch', [name, version, branch]));
            } else if (fallback === 'anyBranch') {
              this.warn(messages.getMessage('warning.onlyVersionsOnBranches', [name, version]));
            }
            break;
          }
        }
      } else {
        throw new SfError('No default dev hub found. Use -v or --target-dev-hub to specify an environment.');
      }
    }

    return packageId;
  }
}
