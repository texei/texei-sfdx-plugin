import { expect } from 'chai';
import { parseObjectNames } from '../../src/shared/objectNames.js';

describe('parseObjectNames', () => {
  for (const [name, text] of [
    ['commas', 'Account,Contact,MyCustomObject__c'],
    ['spaces, as sent by PowerShell', 'Account Contact MyCustomObject__c'],
    ['commas and spaces', ' Account, Contact ,MyCustomObject__c, '],
  ]) {
    it(`accepts ${name}`, () => {
      expect(parseObjectNames(text)).to.deep.equal(['Account', 'Contact', 'MyCustomObject__c']);
    });
  }

  it('accepts a single object', () => {
    expect(parseObjectNames('Account')).to.deep.equal(['Account']);
  });
});
