import { expect } from 'chai';
import { spawnCommand } from '../../src/shared/spawnCommand.js';

describe('spawnCommand', () => {
  it('resolves when the command succeeds', async () => {
    await spawnCommand(process.execPath, ['-e', 'process.exit(0)']);
  });

  it('rejects on failure without leaking arguments', async () => {
    let message = '';
    try {
      await spawnCommand(process.execPath, ['-e', 'process.exit(3)', 'mySecretKey']);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).to.contain('failed with code 3');
    expect(message).to.not.contain('mySecretKey');
  });
});
