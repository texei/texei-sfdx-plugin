import { expect } from 'chai';
import { getPackageNumbers } from '../../src/shared/installationKeys.js';

describe('getPackageNumbers', () => {
  it('numbers the packages in the order of the list', () => {
    expect([...getPackageNumbers(['04tA', '04tB', '04tC'])]).to.deep.equal([
      ['04tA', 1],
      ['04tB', 2],
      ['04tC', 3],
    ]);
  });

  it('gives a single number to a package listed for several package directories', () => {
    expect([...getPackageNumbers(['04tA', '04tB', '04tA', '04tC', '04tB', '04tD'])]).to.deep.equal([
      ['04tA', 1],
      ['04tB', 2],
      ['04tC', 3],
      ['04tD', 4],
    ]);
  });

  it('accepts an empty list', () => {
    expect(getPackageNumbers([]).size).to.equal(0);
  });
});
