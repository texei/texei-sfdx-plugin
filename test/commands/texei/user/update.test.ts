import * as path from 'node:path';
import { Config } from '@oclif/core';
import { expect } from 'chai';
import Update from '../../../../src/commands/texei/user/update.js';

const userId = '005000000000001AAA';

function buildCommand(values: string | undefined, updates: unknown[], users: unknown[] = [{ Id: userId }]): Update {
  const command = new Update([], new Config({ root: path.resolve('package.json') }));
  const sobject = {
    findOne: async () => users[0] ?? null,
    update: async (record: unknown) => {
      updates.push(record);
      return { success: true, id: userId, errors: [] };
    },
  };
  const org = {
    getConnection: () => ({ sobject: () => sobject }),
    getUsername: () => 'user@example.com',
    getOrgId: () => '00D000000000001AAA',
  };
  // Don't resolve a real org
  Object.assign(command, { parse: async () => ({ flags: { values, 'target-org': org } }), log: () => {} });
  return command;
}

describe('user:update', () => {
  it('updates the current user', async () => {
    const updates: unknown[] = [];
    const result = await buildCommand("LanguageLocaleKey='fr' IsActive=true", updates).run();

    expect(updates).to.deep.equal([{ LanguageLocaleKey: 'fr', IsActive: true, Id: userId }]);
    expect(result).to.deep.equal({ org: '00D000000000001AAA', message: `Successfully updated record: ${userId}.` });
  });

  for (const [name, values, users, expected] of [
    ['values are missing', undefined, [{ Id: userId }], 'No values to update'],
    ['the user is not found', 'IsActive=true', [], 'not found'],
  ] as const) {
    it(`fails without updating when ${name}`, async () => {
      const updates: unknown[] = [];
      let message = '';
      try {
        await buildCommand(values, updates, [...users]).run();
      } catch (error) {
        message = (error as Error).message;
      }
      expect(message).to.contain(expected);
      expect(updates).to.deep.equal([]);
    });
  }
});
