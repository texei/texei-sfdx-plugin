import salesforceTypescript from 'eslint-config-salesforce-typescript';
import sfPlugin from 'eslint-plugin-sf-plugin';

export default [
  ...salesforceTypescript,
  ...sfPlugin.configs.recommended,
  ...sfPlugin.configs.migration,
  {
    rules: {
      // This rule requires the Salesforce Apache license header, this project has its own license
      'header/header': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      // "import x = require()" is needed for some CommonJS dependencies
      '@typescript-eslint/no-require-imports': 'off',
      // Its autofix removes assertions that are needed to narrow Json types
      '@typescript-eslint/no-unnecessary-type-assertion': 'off',
      // Existing code to be reviewed case by case, as fixing these can change the behavior
      '@typescript-eslint/no-base-to-string': 'warn',
      '@typescript-eslint/prefer-nullish-coalescing': 'warn',
      '@typescript-eslint/prefer-promise-reject-errors': 'warn',
      '@typescript-eslint/restrict-template-expressions': 'warn',
      'no-useless-assignment': 'warn',
    },
  },
];
