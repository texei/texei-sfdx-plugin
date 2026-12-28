/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/restrict-template-expressions */
/* eslint-disable @typescript-eslint/restrict-plus-operands */
/* eslint-disable @typescript-eslint/no-unsafe-argument */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/explicit-function-return-type */
import {
  SfCommand,
  Flags,
  orgApiVersionFlagWithDeprecations,
  requiredOrgFlagWithDeprecations,
  loglevel,
} from '@salesforce/sf-plugins-core';
import { Messages, SfError } from '@salesforce/core';
import * as puppeteer from 'puppeteer';

// Initialize Messages with the current plugin directory
Messages.importMessagesDirectoryFromMetaUrl(import.meta.url);

// Load the specific messages for this file. Messages from @salesforce/command, @salesforce/core,
// or any library that is using the messages framework can also be loaded this way.
const messages = Messages.loadMessages('texei-sfdx-plugin', 'sharingcalc.resume');

export type SharingcalcResumeResult = {
  message: string;
};

const mapSharingLabel = new Map([
  ['sharingRule', 'Sharing Rule'],
  ['groupMembership', 'Group Membership'],
]);

export default class Resume extends SfCommand<SharingcalcResumeResult> {
  public static readonly summary = messages.getMessage('summary');

  public static readonly examples = ['$ sf texei sharingcalc resume" \nSharing calculations resumed\n'];

  public static readonly flags = {
    'target-org': requiredOrgFlagWithDeprecations,
    'api-version': orgApiVersionFlagWithDeprecations,
    scope: Flags.string({
      char: 's',
      summary: messages.getMessage('flags.scope.summary'),
      options: ['sharingRule', 'groupMembership'],
      default: 'sharingRule',
      required: false,
    }),
    timeout: Flags.integer({
      char: 't',
      summary: messages.getMessage('flags.timeout.summary'),
      required: false,
      default: 120000,
    }),
    // loglevel is a no-op, but this flag is added to avoid breaking scripts and warn users who are using it
    loglevel,
  };

  private timeoutHandler = null;

  public async run(): Promise<SharingcalcResumeResult> {
    const { flags } = await this.parse(Resume);

    // Start timeout handler
    // @ts-ignore: TODO: working code, but look at TS warning
    this.timeoutHandler = setTimeout(() => {
      if (this.timeoutHandler) {
        throw new SfError('There has been a puppeteer timeout while processing Sharing Calc Resume operation');
      }
    }, flags.timeout);

    try {
      // Process operation
      return { message: await this.resumeSharingCalc(flags) };
    } finally {
      // Clear timeout handler, otherwise it would still be running when the operation fails
      // @ts-ignore: TODO: working code, but look at TS warning
      clearTimeout(this.timeoutHandler);
      this.timeoutHandler = null;
    }
  }

  private async resumeSharingCalc(flags) {
    const instanceUrl = flags['target-org'].getConnection(flags['api-version']).instanceUrl;

    const SHARING_CALC_PATH = '/p/own/DeferSharingSetupPage';

    this.spinner.start(`Resuming ${mapSharingLabel.get(flags.scope)} Calculations`, undefined, { stdout: true });
    this.debug('DEBUG Login to Org');

    const browser = await puppeteer.launch({
      args: ['--no-sandbox', '--disable-setuid-sandbox'],
      headless: !(process.env.BROWSER_DEBUG === 'true'),
    });
    const page = await browser.newPage();
    await page.goto(
      `${instanceUrl}/secur/frontdoor.jsp?sid=${flags['target-org'].getConnection(flags['api-version']).accessToken}`,
      { waitUntil: ['domcontentloaded', 'networkidle2'] }
    );
    const navigationPromise = page.waitForNavigation();

    this.debug('DEBUG Opening Defer Sharing Calculations page');

    await page.goto(`${instanceUrl + SHARING_CALC_PATH}`);
    await navigationPromise;

    this.debug("DEBUG Clicking 'Resume' button");

    try {
      // Resume either Group Membership or Sharing Rules
      if (flags.scope === 'groupMembership') {
        await page.click(
          '#gmSect > .pbBody > .pbSubsection > .detailList > tbody > .detailRow > td > input[name="group_resume"].btn'
        );

        // click the yes button to recaulcate group memberships immediately
        await page.click('div#group_resume_dialog_buttons > input[value=" Yes "]');
      } else {
        await page.click(
          '#ep > .pbBody > .pbSubsection > .detailList > tbody > .detailRow > td > input[name="rule_resume"].btn'
        );
      }
    } catch (ex) {
      this.spinner.stop('Failed.');
      await browser.close();
      throw new SfError(`Unable to resume sharing. ${ex.message}`);
    }

    await navigationPromise;

    this.debug('DEBUG Closing browser');

    await browser.close();

    this.spinner.stop('Done.');

    return `Resumed ${mapSharingLabel.get(flags.scope)} Calculations`;
  }
}
