import * as fs from 'node:fs';
import * as path from 'node:path';
import { Config } from '@oclif/core';
import { expect } from 'chai';
import Import from '../../../../src/commands/texei/data/import.js';

type TestRecord = { [field: string]: unknown };

const standardPriceBookId = '01s000000000001AAA';
const lookupFields: { [sobject: string]: string[] } = {
  PricebookEntry: ['Pricebook2Id'],
  Opportunity: ['Pricebook2Id'],
  Quote: ['OtherPriceBook'],
};

describe('data:import', () => {
  let inputdir: string;

  beforeEach(() => {
    // The command reads files from a path relative to the current directory
    inputdir = path.relative(process.cwd(), fs.mkdtempSync(path.join(process.cwd(), 'test-data-import-')));
  });

  afterEach(() => {
    fs.rmSync(inputdir, { recursive: true });
  });

  // Import the files and return the records inserted for each sObject, and the queries on price books
  async function runImport(
    files: { [sobject: string]: TestRecord[] },
    priceBooks: TestRecord[] = [{ Id: standardPriceBookId }]
  ): Promise<{ inserted: { [sobject: string]: TestRecord[] }; priceBookQueries: number }> {
    Object.entries(files).forEach(([name, records], index) => {
      const withAttributes = records.map(({ ref, ...fields }) => ({ attributes: { referenceId: ref }, ...fields }));
      fs.writeFileSync(path.join(inputdir, `${index + 1}-${name}.json`), JSON.stringify({ records: withAttributes }));
    });

    const inserted: { [sobject: string]: TestRecord[] } = {};
    let priceBookQueries = 0;
    let lastId = 0;
    const connection = {
      query: async (soql: string) => {
        if (soql.includes('from User')) return { records: [{ Id: '005000000000001AAA' }] };
        if (soql.includes('FROM Pricebook2')) {
          priceBookQueries++;
          return { records: priceBooks };
        }
        return { records: [] };
      },
      sobject: (name: string) => ({
        describe: async () => ({
          fields: (lookupFields[name] ?? []).map((field) => ({
            name: field,
            createable: true,
            referenceTo: ['Pricebook2'],
          })),
        }),
        insert: async (records: TestRecord[]) => {
          inserted[name] = records.map((record) =>
            Object.fromEntries(Object.entries(record).filter(([field]) => field !== 'attributes'))
          );
          return records.map(() => ({ success: true, id: `new${++lastId}`, errors: [] }));
        },
      }),
    };
    const org = { getConnection: () => connection, getUsername: () => 'user@example.com' };
    const command = new Import([], new Config({ root: path.resolve('package.json') }));
    // Don't resolve a real org
    Object.assign(command, {
      parse: async () => ({ flags: { inputdir, 'target-org': org } }),
      spinner: { start: () => {}, stop: () => {} },
      debug: () => {},
    });
    await command.run();
    return { inserted, priceBookQueries };
  }

  it('links records to the standard price book of the target org, without creating it', async () => {
    const { inserted, priceBookQueries } = await runImport({
      Pricebook2: [
        { ref: 'StandardPriceBook', Name: 'Standard Price Book' },
        { ref: 'PriceBookRef1', Name: 'Partner' },
      ],
      PricebookEntry: [
        { ref: 'PriceBookEntryRef1', Pricebook2Id: 'StandardPriceBook' },
        { ref: 'PriceBookEntryRef2', Pricebook2Id: 'PriceBookRef1' },
      ],
      Opportunity: [
        { ref: 'OpportunityRef1', Pricebook2Id: 'StandardPriceBook' },
        { ref: 'OpportunityRef2', Pricebook2Id: 'PriceBookRef1' },
        { ref: 'OpportunityRef3', Pricebook2Id: null },
      ],
      Quote: [{ ref: 'QuoteRef1', OtherPriceBook: 'StandardPriceBook' }],
    });

    expect(inserted.Pricebook2).to.deep.equal([{ Name: 'Partner' }]);
    expect(inserted.PricebookEntry).to.deep.equal([{ Pricebook2Id: standardPriceBookId }, { Pricebook2Id: 'new1' }]);
    expect(inserted.Opportunity).to.deep.equal([
      { Pricebook2Id: standardPriceBookId },
      { Pricebook2Id: 'new1' },
      { Pricebook2Id: null },
    ]);
    expect(inserted.Quote).to.deep.equal([{ OtherPriceBook: standardPriceBookId }]);
    expect(priceBookQueries).to.equal(1);
  });

  it('imports standard prices before custom ones, keeping the order otherwise', async () => {
    const { inserted } = await runImport({
      Pricebook2: [{ ref: 'PriceBookRef1', Name: 'Partner' }],
      PricebookEntry: [
        { ref: 'PriceBookEntryRef1', Pricebook2Id: 'PriceBookRef1', UnitPrice: 1 },
        { ref: 'PriceBookEntryRef2', Pricebook2Id: 'StandardPriceBook', UnitPrice: 2 },
        { ref: 'PriceBookEntryRef3', Pricebook2Id: 'PriceBookRef1', UnitPrice: 3 },
        { ref: 'PriceBookEntryRef4', Pricebook2Id: 'StandardPriceBook', UnitPrice: 4 },
      ],
    });
    expect(inserted.PricebookEntry.map((record) => record.UnitPrice)).to.deep.equal([2, 4, 1, 3]);
  });

  it('works when price books are not part of the import', async () => {
    const { inserted } = await runImport({
      Opportunity: [{ ref: 'OpportunityRef1', Pricebook2Id: 'StandardPriceBook' }],
    });
    expect(inserted.Opportunity).to.deep.equal([{ Pricebook2Id: standardPriceBookId }]);
  });

  it("doesn't need price books when no record is linked to the standard one", async () => {
    const { inserted, priceBookQueries } = await runImport({ Account: [{ ref: 'AccountRef1', Name: 'Texei' }] }, []);
    expect(inserted.Account).to.deep.equal([{ Name: 'Texei' }]);
    expect(priceBookQueries).to.equal(0);
  });

  it("fails with a clear message when the standard price book can't be found", async () => {
    let message = '';
    try {
      await runImport({ Opportunity: [{ ref: 'OpportunityRef1', Pricebook2Id: 'StandardPriceBook' }] }, []);
    } catch (error) {
      message = (error as Error).message;
    }
    expect(message).to.contain("standard price book, but it can't be found");
  });
});
