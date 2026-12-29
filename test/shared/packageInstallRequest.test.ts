import { expect } from 'chai';
import { getInstallErrors, getPackageInstallValues } from '../../src/shared/packageInstallRequest.js';

const packageVersionId = '04t000000000001AAA';

describe('getPackageInstallValues', () => {
  it('only sets the package version when no flag is used, to keep the defaults of Salesforce', () => {
    expect(getPackageInstallValues({ packageVersionId })).to.deep.equal({
      SubscriberPackageVersionKey: packageVersionId,
    });
  });

  it('converts the flags like sf package install', () => {
    expect(
      getPackageInstallValues({
        packageVersionId,
        installationKey: 'myKey',
        securityType: 'AllUsers',
        apexCompile: 'package',
        upgradeType: 'DeprecateOnly',
      })
    ).to.deep.equal({
      SubscriberPackageVersionKey: packageVersionId,
      Password: 'myKey',
      SecurityType: 'full',
      ApexCompileType: 'package',
      UpgradeType: 'deprecate-only',
    });
    expect(getPackageInstallValues({ packageVersionId, securityType: 'AdminsOnly' }).SecurityType).to.equal('none');
    expect(getPackageInstallValues({ packageVersionId, upgradeType: 'Delete' }).UpgradeType).to.equal('delete-only');
    expect(getPackageInstallValues({ packageVersionId, upgradeType: 'Mixed' }).UpgradeType).to.equal('mixed-mode');
  });

  it('refuses a value that sf package install would refuse', () => {
    for (const flags of [{ securityType: 'allusers' }, { apexCompile: 'none' }, { upgradeType: 'toString' }]) {
      expect(() => getPackageInstallValues({ packageVersionId, ...flags })).to.throw('to be one of');
    }
  });
});

describe('getInstallErrors', () => {
  it('lists the errors of the installation', () => {
    expect(getInstallErrors({ Errors: { errors: [{ message: 'First' }, { message: 'Second' }] } })).to.equal(
      '1) First\n2) Second'
    );
  });

  it('accepts an installation without error details', () => {
    expect(getInstallErrors({ Errors: null })).to.equal('');
    expect(getInstallErrors({})).to.equal('');
  });
});
