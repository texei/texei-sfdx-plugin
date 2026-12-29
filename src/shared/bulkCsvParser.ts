import csv = require('csvtojson');

type FieldDescription = { name: string; type: string };

// Types of fields whose values are not text in the records returned by the REST API
const NOT_TEXT_TYPES = new Set(['boolean', 'int', 'long', 'double', 'currency', 'percent']);

/**
 * Creates the parser reading the CSV returned by a bulk query.
 *
 * Everything is text in a CSV, so the parser guesses the type of the values. Fields that are not numbers
 * or checkboxes are read as text, so that a text like '00123' or 'true' is not converted.
 * Columns that are not fields of the object (fields of a parent record) are still guessed.
 */
export function createBulkCsvParser(fields: FieldDescription[]): ReturnType<typeof csv> {
  const colParser: { [column: string]: 'string' } = {};
  for (const field of fields) {
    if (!NOT_TEXT_TYPES.has(field.type)) {
      colParser[field.name] = 'string';
    }
  }

  return csv({ flatKeys: false, checkType: true, colParser });
}
