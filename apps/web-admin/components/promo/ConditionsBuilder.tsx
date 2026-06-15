// Components / promo / ConditionsBuilder
//
// v2 simplification: the structured "conditions" builder is no longer
// used by the PromoProduct form. The admin now collects a single free-
// text `notes` field plus `includes` / `excludes` chip lists. This
// component is kept as a stub so any leftover import compiles, but it
// renders nothing and never produces output. It can be safely deleted
// once all callers are confirmed migrated.

import React from 'react';

export interface ConditionsBuilderScopeOption {
  id: string;
  name: string;
}

export interface ConditionsBuilderScope {
  stores?: ConditionsBuilderScopeOption[];
  categories?: ConditionsBuilderScopeOption[];
  products?: ConditionsBuilderScopeOption[];
}

export interface ConditionsBuilderProps {
  // v2: the form passes a callback for back-compat only. The builder
  // never invokes it; if it did, it would emit the empty array.
  value: never[];
  onChange?: (next: never[]) => void;
  scopeOptions?: ConditionsBuilderScope;
  disabled?: boolean;
}

const ConditionsBuilder: React.FC<ConditionsBuilderProps> = () => {
  return null;
};

export default ConditionsBuilder;
