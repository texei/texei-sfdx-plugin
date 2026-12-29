/**
 * Returns the filters to use when exporting an object: the ones of the data plan, and the ones
 * needed for the exported records to be importable.
 *
 * Direct relations between an account and a contact are created by Salesforce from Contact.AccountId:
 * importing them fails with a duplicate error, so they are not exported.
 */
export function getExportFilters(sobjectName: string, filters?: string): string | undefined {
  // Filters of the data plan take precedence if they already deal with direct relations
  if (sobjectName !== 'AccountContactRelation' || (filters && /\bIsDirect\b/i.test(filters))) {
    return filters;
  }

  return filters ? `(${filters}) AND IsDirect = false` : 'IsDirect = false';
}
