import { SfError } from '@salesforce/core';

/**
 * Parses a sequence of <fieldName>=<value> pairs separated by whitespace, e.g. "LanguageLocaleKey='fr' IsActive=true".
 * Follows the same rules as the --values flag of "sf data update record": values containing spaces
 * must be quoted (single or double quotes) and true / false are converted to booleans.
 */
export function parseKeyValuePairs(text: string): Record<string, string | boolean> {
  const result: Record<string, string | boolean> = {};

  for (const pair of splitPairs(text)) {
    // Only split on the first '=', the value itself can contain some
    const separatorIndex = pair.indexOf('=');
    if (separatorIndex < 1) {
      throw new SfError(`Malformed <fieldName>=<value> pair: ${pair}`);
    }
    result[pair.slice(0, separatorIndex)] = toBooleanIfApplicable(pair.slice(separatorIndex + 1));
  }

  return result;
}

function splitPairs(text: string): string[] {
  // A lone quote is an apostrophe, not a delimiter
  const quotes = ["'", '"'].filter((quote) => text.split(quote).length > 2);
  const pairs: string[] = [];
  let currentPair = '';
  let openedQuote: string | undefined;

  for (const char of text) {
    if (openedQuote ? char === openedQuote : quotes.includes(char)) {
      openedQuote = openedQuote ? undefined : char;
    } else if (!openedQuote && /\s/.test(char)) {
      if (currentPair) pairs.push(currentPair);
      currentPair = '';
    } else {
      currentPair += char;
    }
  }
  if (currentPair) pairs.push(currentPair);

  return pairs;
}

function toBooleanIfApplicable(value: string): string | boolean {
  const normalizedValue = value.trim().toLowerCase();
  if (normalizedValue === 'true') return true;
  if (normalizedValue === 'false') return false;
  return value;
}
