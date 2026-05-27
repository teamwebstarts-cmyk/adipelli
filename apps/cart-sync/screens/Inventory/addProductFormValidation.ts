/**
 * Add New Product wizard validation — aligned with product schema / backend:
 * required: name, category, upc (mongoose + POST /product).
 * UI-required fields on each step are enforced before continuing.
 */

export type AddProductFormData = {
  name: string;
  description: string;
  category: string;
  brand: string;
  price: string;
  costPrice: string;
  stock: string;
  minStock: string;
  maxStock: string;
  sku: string;
  upc: string;
  barcode: string;
  variants: string;
  weight: string;
  dimensions: string;
  manufacturer: string;
  supplier: string;
  warranty: string;
  tags: string;
  notes: string;
  image: string;
};

export type AddProductFieldKey = keyof AddProductFormData;
export type AddProductFieldErrors = Partial<Record<AddProductFieldKey, string>>;

export type AddProductValidationResult = {
  valid: boolean;
  errors: AddProductFieldErrors;
  /** First error — suitable for toast / alert */
  message: string;
};

function trim(value: string): string {
  return value.trim();
}

function parseNonNegativeDecimal(value: string): number | null {
  const raw = trim(value);
  if (!raw) return null;
  if (!/^\d+(\.\d+)?$/.test(raw)) return null;
  const n = parseFloat(raw);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function parseNonNegativeInteger(value: string): number | null {
  const raw = trim(value);
  if (!raw) return null;
  if (!/^\d+$/.test(raw)) return null;
  const n = parseInt(raw, 10);
  if (!Number.isFinite(n) || n < 0) return null;
  return n;
}

function firstErrorMessage(errors: AddProductFieldErrors): string {
  const first = Object.values(errors).find(Boolean);
  return first ?? 'Please complete all required fields';
}

/** Validate fields for the current wizard step before Continue. */
export function validateAddProductStep(
  step: 1 | 2 | 3 | 4,
  data: AddProductFormData,
): AddProductValidationResult {
  const errors: AddProductFieldErrors = {};

  if (step === 1) {
    if (!trim(data.name)) {
      errors.name = 'Product name is required';
    }
    if (!trim(data.description)) {
      errors.description = 'Description is required';
    }
    if (!trim(data.category)) {
      errors.category = 'Category is required';
    }
    if (!trim(data.brand)) {
      errors.brand = 'Brand is required';
    }
  }

  if (step === 2) {
    if (parseNonNegativeDecimal(data.price) === null) {
      errors.price = 'Enter a valid selling price';
    }
    if (parseNonNegativeInteger(data.stock) === null) {
      errors.stock = 'Enter a valid current stock quantity';
    }
    if (trim(data.costPrice) && parseNonNegativeDecimal(data.costPrice) === null) {
      errors.costPrice = 'Enter a valid cost price';
    }
    if (trim(data.minStock) && parseNonNegativeInteger(data.minStock) === null) {
      errors.minStock = 'Enter a valid min stock alert';
    }
    if (trim(data.maxStock) && parseNonNegativeInteger(data.maxStock) === null) {
      errors.maxStock = 'Enter a valid max stock capacity';
    }
  }

  if (step === 3) {
    if (!trim(data.upc)) {
      errors.upc = 'UPC is required';
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: firstErrorMessage(errors),
  };
}

/** Full form validation before save (all required steps). */
export function validateAddProductForm(data: AddProductFormData): AddProductValidationResult {
  const errors: AddProductFieldErrors = {};
  for (const step of [1, 2, 3] as const) {
    const stepResult = validateAddProductStep(step, data);
    Object.assign(errors, stepResult.errors);
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
    message: firstErrorMessage(errors),
  };
}

/** Step to open when save fails so the user can fix fields. */
export function addProductStepForField(field: AddProductFieldKey): 1 | 2 | 3 | 4 {
  if (field === 'price' || field === 'costPrice' || field === 'stock' || field === 'minStock' || field === 'maxStock') {
    return 2;
  }
  if (
    field === 'upc' ||
    field === 'sku' ||
    field === 'barcode' ||
    field === 'variants' ||
    field === 'weight' ||
    field === 'dimensions'
  ) {
    return 3;
  }
  if (field === 'manufacturer' || field === 'supplier' || field === 'warranty' || field === 'notes') {
    return 4;
  }
  return 1;
}
