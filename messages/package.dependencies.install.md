# summary

install dependent Packages for a sfdx project

# flags.installationkeys.summary

installation keys of the key-protected packages, with the number of each package: "1:MyPackage1Key 3:MyPackage3Key"

# flags.installationkeys.description

Nothing in sfdx-project.json says which packages need an installation key, so each key is given with the number of its package, in quotes and separated by spaces: "1:MyPackage1Key 3:MyPackage3Key". Packages without a key can be left out or written without a key ("2:").

The number of a package is its position in the list displayed by the command, whether it is already installed in the org or not. A package listed for several package directories has a single number, the one of its first position.

In a project with several package directories, the numbers are easier to find when installing the dependencies of one package at a time, with the --packages flag.

# flags.branch.summary

branch of the package versions to install, for dependencies using LATEST or a build number

# flags.branch.description

Versions are found like the Salesforce CLI does when it creates a package version. The "branch" of a dependency in sfdx-project.json is used first, then this flag. Without any branch, only versions created without a branch are used. With this flag and LATEST, a dependency with no version on the branch uses its latest version without a branch. RELEASED ignores branches.

# info.noVersionOnBranch

%s %s has no version on branch %s, using the latest version without a branch.

# warning.onlyVersionsOnBranches

%s %s has no version without a branch, so the highest build number of all branches is used. The Salesforce CLI would not find this version when creating a package version: set the "branch" of the dependency in sfdx-project.json, or use the --branch flag.

# flags.packages.summary

comma-separated list of the packages to install related dependencies

# flags.securitytype.summary

security access type for the installed package (see sf packageinstall for default value)

# flags.namespaces.summary

filter package installation by namespace

# flags.wait.summary

number of minutes to wait for installation status (also used for publishwait). Default is 10

# flags.noprompt.summary

allow Remote Site Settings and Content Security Policy websites to send or receive data without confirmation

# flags.apexcompile.summary

compile all Apex in the org and package, or only Apex in the package (see force:package:install for default value)

# flags.upgrade-type.summary

upgrade type for the package installation; available only for unlocked packages (see sf packageinstall for default value)

# info.waitingForPublish

Waiting for the package version to be available in the org

# info.installing

Installing

# prompt.upgradeTypeDelete

The Delete upgrade type permanently deletes metadata types that have been removed from the package. Deleted metadata can't be recovered. Do you want to continue?

# prompt.enableExternalSites

This package might send or receive data from these third-party websites:

%s

Grant access?

# error.upgradeTypeDenied

The installation was canceled: the Delete upgrade type was not confirmed.

# error.installTimeout

The installation of %s didn't end in %s minutes. It goes on in the org, but the next packages were not installed, as they may depend on it.

# error.installTimeout.action

Run the command again once the installation is over, or use --wait to wait longer.

# error.installFailed

The installation of %s failed with status %s.
%s
