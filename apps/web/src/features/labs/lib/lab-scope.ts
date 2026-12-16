import {
  type CatalogScopeRules,
  catalogScopeRules,
  personalScopeRules,
} from '#/shared/lib/catalog/catalog-scope';

/** What differs between the personal list and the admin catalog. */
export type LabScopeRules = CatalogScopeRules & { emptyDescription: string };

export const personalLabRules: LabScopeRules = {
  ...personalScopeRules,
  emptyDescription: 'Add your own to see it here.',
};

export const catalogLabRules: LabScopeRules = {
  ...catalogScopeRules,
  emptyDescription: 'Add a catalog lab to see it here.',
};
