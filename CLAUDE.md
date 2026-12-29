# texei-sfdx-plugin

Salesforce CLI plugin (`sf texei ...`), written in TypeScript as an ES module, built on oclif and `@salesforce/sf-plugins-core`. Requires Node 22 or later. Uses yarn (do not commit `package-lock.json`).

## Commands

- `yarn install` - install dependencies
- `yarn build` - compile and lint
- `yarn test` - full check: unit tests, lint, command reference, command snapshot and JSON schemas
- `yarn test:only` - unit tests only
- `yarn mocha test/shared/objectNames.test.ts` - run a single test file
- `yarn format` - format with prettier
- `./bin/dev.js texei data export --help` - run a command from the sources, without building

The CI runs `yarn build` and `yarn test` on Ubuntu and Windows, with Node 22 and 24. Code must work on both systems: build paths with `node:path`, and remember that shells differ (PowerShell can turn an unquoted `a,b,c` into `a b c`).

## Layout

- `src/commands/texei/<topic>/<command>.ts` - one file per command, the path is the command name
- `messages/<topic>.<command>.md` - summary, description and flag texts of each command
- `src/shared/` - helpers used by several commands
- `test/` - mocha and chai tests, same tree as `src/`
- `command-snapshot.json` - list of commands and flags, compared by `yarn test`
- `lib/` and `docs/` are generated, never edit them

## Conventions

- Commands extend `SfCommand`, declare their flags with `Flags` and load their texts with `Messages.loadMessages('texei-sfdx-plugin', '<topic>.<command>')`. No user-facing text for summaries and flags in the code.
- Relative imports end with `.js` (ES modules).
- Throw `SfError` when a command fails. A command that did not do its job must exit with a non-zero code, so that CI jobs can detect it: do not just log the error.
- When a command or a flag is added, renamed or removed, update the snapshot with `./bin/dev.js snapshot:generate` and commit `command-snapshot.json`. Removing or renaming a flag breaks user scripts: prefer deprecating it.
- Several commands exist to complete a standard Salesforce CLI feature. Before changing how one behaves, check what Salesforce does for the same input, and stay consistent with it.
- Add or update unit tests with a fix when the logic can be tested without an org (see `test/commands/texei/data/import.test.ts` for a command tested with a stubbed connection).

## Things to know

- `data export` and `data import` were first made to fill scratch orgs. Records are linked with reference ids, record types with their developer name, and user lookups are replaced by the user running the import unless users are in the data plan.
- `data export` has two modes, `rest` and `bulk`. The two APIs do not return the same format (the bulk one returns CSV, where everything is text), so a change in the export has to be checked in both.
- The standard price book is never imported: its reference is mapped to the one of the target org.
- Commands using puppeteer (`sharingcalc`, `cpqsettings`, and others driving the Salesforce UI) cannot be tested in CI, which skips the browser download. They depend on the Salesforce UI and can break with a Salesforce release.
- Some commands still assume `force-app/main/default`. New code should read the package directories of `sfdx-project.json` (see `src/shared/sfdxProjectFolder.ts`).

## Commits, pull requests and issues

- Commit messages in English, with a short imperative title saying what changes for the user, and a body explaining why when it is not obvious.
- A pull request that fixes an issue has `Fixes #<number>` in its description, so that the issue is linked and closed when it is merged.
- A version is released with a `Bump version to x.y.z` commit changing `version` in `package.json`, and a `vx.y.z` tag.
- The documentation site is generated from the commands and their messages, and published by a workflow on each push on `master`.
