import { expect } from 'chai';
import { parseKeyValuePairs } from '../../src/shared/keyValueParser.js';

describe('parseKeyValuePairs', () => {
  it('parses several pairs and converts booleans', () => {
    expect(
      parseKeyValuePairs('LanguageLocaleKey=en_US UserPermissionsMarketingUser=true IsActive=False')
    ).to.deep.equal({
      LanguageLocaleKey: 'en_US',
      UserPermissionsMarketingUser: true,
      IsActive: false,
    });
  });

  it('handles quoted values', () => {
    expect(parseKeyValuePairs("LanguageLocaleKey='fr' Title=\"Head of 'Sales'\"")).to.deep.equal({
      LanguageLocaleKey: 'fr',
      Title: "Head of 'Sales'",
    });
  });

  it('keeps lone apostrophes, equal signs and shell characters as is', () => {
    expect(parseKeyValuePairs("LastName=O'Brien Title=a=b;$(whoami)")).to.deep.equal({
      LastName: "O'Brien",
      Title: 'a=b;$(whoami)',
    });
  });

  it('throws on malformed pairs', () => {
    expect(() => parseKeyValuePairs('LanguageLocaleKey')).to.throw('Malformed');
  });
});
