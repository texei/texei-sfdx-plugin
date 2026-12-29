import { expect } from 'chai';
import { getPackageVersionQueries } from '../../src/shared/packageVersionQueries.js';

const packageId = '0Ho000000000001AAA';
const conditions = (versionNumber: string, branches: { dependencyBranch?: string; flagBranch?: string } = {}) =>
  getPackageVersionQueries({ packageId, versionNumber, ...branches }).map(({ query, fallback }) => ({
    // Only keep what differs from one query to another
    where: query
      .slice(query.indexOf('IsDeprecated = false') + 'IsDeprecated = false '.length, query.indexOf('ORDER'))
      .trim(),
    fallback,
  }));

describe('getPackageVersionQueries', () => {
  it('only looks at versions without a branch for LATEST, then at all branches', () => {
    expect(conditions('1.3.3.LATEST')).to.deep.equal([
      { where: 'and Branch=null', fallback: undefined },
      { where: '', fallback: 'anyBranch' },
    ]);
  });

  it('uses the --branch flag, then versions without a branch for LATEST', () => {
    expect(conditions('1.3.3.LATEST', { flagBranch: ' feature-x ' })).to.deep.equal([
      { where: "and Branch='feature-x'", fallback: undefined },
      { where: 'and Branch=null', fallback: 'noBranch' },
    ]);
  });

  it('uses the branch of the dependency before the --branch flag, without fallback', () => {
    expect(conditions('1.3.3.LATEST', { dependencyBranch: 'dep', flagBranch: 'flag' })).to.deep.equal([
      { where: "and Branch='dep'", fallback: undefined },
    ]);
  });

  it('ignores branches for RELEASED', () => {
    expect(conditions('1.3.3.RELEASED', { dependencyBranch: 'dep', flagBranch: 'flag' })).to.deep.equal([
      { where: 'and IsReleased=true', fallback: undefined },
    ]);
  });

  it('filters on the build number when there is one, without falling back from the --branch flag', () => {
    expect(conditions('1.3.3.7')).to.deep.equal([
      { where: 'and BuildNumber=7 and Branch=null', fallback: undefined },
      { where: 'and BuildNumber=7', fallback: 'anyBranch' },
    ]);
    expect(conditions('1.3.3.7', { flagBranch: 'flag' })).to.deep.equal([
      { where: "and BuildNumber=7 and Branch='flag'", fallback: undefined },
    ]);
  });

  it('filters on the version, the namespaces, and escapes quotes', () => {
    const [{ query }] = getPackageVersionQueries({
      packageId,
      versionNumber: '1.2.3.LATEST',
      namespaces: ['ns1', 'ns2'],
      flagBranch: "it's",
    });
    expect(query).to.include(`Package2Id='${packageId}' and MajorVersion=1 and MinorVersion=2 and PatchVersion=3 `);
    expect(query).to.include("and Package2.NamespacePrefix IN ('ns1','ns2') ");
    expect(query).to.include("and Branch='it\\'s' ");
    expect(query.endsWith('ORDER BY BuildNumber DESC Limit 1')).to.equal(true);
  });
});
