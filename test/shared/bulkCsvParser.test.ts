import { expect } from 'chai';
import { createBulkCsvParser } from '../../src/shared/bulkCsvParser.js';

const fields = [
  { name: 'Id', type: 'id' },
  { name: 'Name', type: 'string' },
  { name: 'AccountNumber', type: 'string' },
  { name: 'Phone', type: 'phone' },
  { name: 'Description', type: 'textarea' },
  { name: 'NumberOfEmployees', type: 'int' },
  { name: 'AnnualRevenue', type: 'currency' },
  { name: 'Probability', type: 'percent' },
  { name: 'IsPartner', type: 'boolean' },
  { name: 'RecordTypeId', type: 'reference' },
];

describe('createBulkCsvParser', () => {
  it('keeps the values of text fields as text', async () => {
    const records = await createBulkCsvParser(fields).fromString(
      [
        '"Id","Name","AccountNumber","Phone","Description"',
        '"001000000000001AAA","2024","00012345678901","0123456789","{""a"":1}"',
        '"001000000000002AAA","true","1e5","","null"',
      ].join('\n')
    );

    expect(records).to.deep.equal([
      {
        Id: '001000000000001AAA',
        Name: '2024',
        AccountNumber: '00012345678901',
        Phone: '0123456789',
        Description: '{"a":1}',
      },
      { Id: '001000000000002AAA', Name: 'true', AccountNumber: '1e5', Phone: '', Description: 'null' },
    ]);
  });

  it('converts numbers and checkboxes', async () => {
    const records = await createBulkCsvParser(fields).fromString(
      [
        '"Name","NumberOfEmployees","AnnualRevenue","Probability","IsPartner"',
        '"Texei","75008.0","1250.5","12.5","true"',
        '"Other","0","","","false"',
      ].join('\n')
    );

    expect(records).to.deep.equal([
      { Name: 'Texei', NumberOfEmployees: 75008, AnnualRevenue: 1250.5, Probability: 12.5, IsPartner: true },
      { Name: 'Other', NumberOfEmployees: 0, AnnualRevenue: '', Probability: '', IsPartner: false },
    ]);
  });

  it('nests the fields of parent records', async () => {
    const records = await createBulkCsvParser(fields).fromString(
      ['"Name","RecordTypeId","RecordType.DeveloperName"', '"Texei","012000000000001AAA","Customer"'].join('\n')
    );

    expect(records).to.deep.equal([
      { Name: 'Texei', RecordTypeId: '012000000000001AAA', RecordType: { DeveloperName: 'Customer' } },
    ]);
  });
});
