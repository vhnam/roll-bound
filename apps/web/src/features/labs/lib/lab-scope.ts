import {
  type CatalogScopeRules,
  catalogScopeRules,
  personalScopeRules,
} from '#/shared/lib/catalog/catalog-scope';

/** What differs between the personal list and the admin catalog. */
export type LabScopeRules = CatalogScopeRules;

export const personalLabRules: LabScopeRules = {
  ...personalScopeRules,
};

export const catalogLabRules: LabScopeRules = {
  ...catalogScopeRules,
};
