import { spawn } from 'cross-spawn';

/**
 * Runs a command without going through a shell, sharing the current terminal.
 * cross-spawn is needed for Windows, where sf is a .cmd file that node can't spawn directly.
 * Arguments are not part of the error message, as they can contain secrets like installation keys.
 */
export function spawnCommand(command: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: 'inherit' });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`${command} ${args[0] ?? ''} failed with code ${code ?? 'unknown'}`));
      }
    });
  });
}
