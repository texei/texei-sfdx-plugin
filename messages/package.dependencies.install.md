# summary

install dependent Packages for a sfdx project

# flags.installationkeys.summary

installation keys of the key-protected packages, with the number of each package: "1:MyPackage1Key 3:MyPackage3Key"

# flags.installationkeys.description

Nothing in sfdx-project.json says which packages need an installation key, so each key is given with the number of its package, in quotes and separated by spaces: "1:MyPackage1Key 3:MyPackage3Key". Packages without a key can be left out or written without a key ("2:").

Packages are numbered in the order they are installed, which is the order of the list displayed by the command. Packages that are skipped don't count: the ones already installed in the org, and the ones already installed for a previous package directory when several directories have the same dependency.

In a project with several package directories, the numbers are easier to find when installing the dependencies of one package at a time, with the --packages flag.

# flags.branch.summary

the package version’s branch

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
