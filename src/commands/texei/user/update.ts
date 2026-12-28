/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import {
  SfCommand,
  Flags,
  orgApiVersionFlagWithDeprecations,
  requiredOrgFlagWithDeprecations,
  loglevel,
} from '@salesforce/sf-plugins-core';
import { Messages, SfError } from '@salesforce/core';
import { parseKeyValuePairs } from '../../../shared/keyValueParser.js';

// Initialize Messages with the current plugin directory
Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);

// Load the specific messages for this file. Messages from @salesforce/command, @salesforce/core,
// or any library that is using the messages framework can also be loaded this way.
const messages = Messages.loadMessages('texei-sfdx-plugin', 'user.update');

export type UpdateResult = {
  org: string;
  message: string;
};

export default class Update extends SfCommand<UpdateResult> {
  public static readonly summary = messages.getMessage('summary');

  public static readonly examples = [
    'sf texei user update --target-org myOrg@example.com --values "LanguageLocaleKey=\'fr\'" \nSuccessfully updated record: 005D2A90N8A11SVPE2.',
    'sf texei user update  --values "UserPermissionsKnowledgeUser=true" --json',
    'sf texei user update  --values "LanguageLocaleKey=en_US UserPermissionsMarketingUser=true" --json',
  ];

  public static readonly flags = {
    'target-org': requiredOrgFlagWithDeprecations,
    'api-version': orgApiVersionFlagWithDeprecations,
    values: Flags.string({ char: 'v', summary: messages.getMessage('flags.values.summary') }),
    // loglevel is a no-op, but this flag is added to avoid breaking scripts and warn users who are using it
    loglevel,
  };

  public async run(): Promise<UpdateResult> {
    const { flags } = await this.parse(Update);

    // values is optional, but there is nothing to update without it
    if (!flags.values) {
      throw new SfError('No values to update, please use the --values flag.');
    }
    const values = parseKeyValuePairs(flags.values);

    const connection = flags['target-org'].getConnection(flags['api-version']);
    const username = flags['target-org'].getUsername();

    const user = await connection.sobject('User').findOne({ Username: username }, ['Id']);
    if (!user?.Id) {
      throw new SfError(`User ${username} not found.`);
    }

    // Any API error is thrown by jsforce, sf library will manage the way to display it
    const saveResult = await connection.sobject('User').update({ ...values, Id: user.Id });
    if (!saveResult.success) {
      throw new SfError(saveResult.errors.map((error) => error.message).join('\n'));
    }

    const result = `Successfully updated record: ${user.Id}.`;
    this.log(result);

    // Everything went fine, return an object that will be used for --json
    return { org: flags['target-org'].getOrgId(), message: result };
  }
}
