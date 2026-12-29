import { expect } from 'chai';
import { getExportFilters } from '../../src/shared/exportFilters.js';

describe('getExportFilters', () => {
  it('keeps the filters of other objects', () => {
    expect(getExportFilters('Account', "Name LIKE 'Texei%'")).to.equal("Name LIKE 'Texei%'");
    expect(getExportFilters('Account')).to.equal(undefined);
    expect(getExportFilters('Account', '')).to.equal('');
  });

  it('excludes direct relations between accounts and contacts', () => {
    expect(getExportFilters('AccountContactRelation')).to.equal('IsDirect = false');
    expect(getExportFilters('AccountContactRelation', '')).to.equal('IsDirect = false');
  });

  it('adds the exclusion to the filters of the data plan', () => {
    expect(getExportFilters('AccountContactRelation', "Roles = 'Other' OR IsActive = true")).to.equal(
      "(Roles = 'Other' OR IsActive = true) AND IsDirect = false"
    );
  });

  it('keeps the filters of the data plan when they already use IsDirect', () => {
    expect(getExportFilters('AccountContactRelation', 'isdirect = true')).to.equal('isdirect = true');
  });
});
