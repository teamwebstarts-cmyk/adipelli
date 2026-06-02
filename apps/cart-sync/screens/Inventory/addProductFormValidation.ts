/**
 * Add New Product wizard validation — aligned with product schema / backend:
 * required: name, category, upc (mongoose + POST /product).
 * UI-required fields on each step are enforced before continuing.
 */

export type AddProductFormData = {
  name: string;
  description: string;
  ingredients: string;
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
    } else if (data.name.length > 80) {
      errors.name = 'Product name cannot exceed 80 characters';
    }
    if (!trim(data.description)) {
      errors.description = 'Description is required';
    } else if (data.description.length > 500) {
      errors.description = 'Description cannot exceed 500 characters';
    }
    if (data.ingredients && data.ingredients.length > 500) {
      errors.ingredients = 'Ingredients cannot exceed 500 characters';
    }
    if (!trim(data.category)) {
      errors.category = 'Category is required';
    } else if (data.category.length > 50) {
      errors.category = 'Category cannot exceed 50 characters';
    }
    if (!trim(data.brand)) {
      errors.brand = 'Brand is required';
    } else if (data.brand.length > 50) {
      errors.brand = 'Brand cannot exceed 50 characters';
    }
  }

  if (step === 2) {
    const priceVal = parseNonNegativeDecimal(data.price);
    if (priceVal === null) {
      errors.price = 'Enter a valid selling price';
    } else if (priceVal >= 1000000) {
      errors.price = 'Selling price cannot exceed 6 digits (max $999,999.99)';
    }

    const stockVal = parseNonNegativeInteger(data.stock);
    if (stockVal === null) {
      errors.stock = 'Enter a valid current stock quantity';
    } else if (stockVal > 999999) {
      errors.stock = 'Stock quantity cannot exceed 6 digits (max 999,999)';
    }

    if (trim(data.costPrice)) {
      const costVal = parseNonNegativeDecimal(data.costPrice);
      if (costVal === null) {
        errors.costPrice = 'Enter a valid cost price';
      } else if (costVal >= 1000000) {
        errors.costPrice = 'Cost price cannot exceed 6 digits (max $999,999.99)';
      }
    }

    if (trim(data.minStock)) {
      const minStockVal = parseNonNegativeInteger(data.minStock);
      if (minStockVal === null) {
        errors.minStock = 'Enter a valid min stock alert';
      } else if (minStockVal > 999999) {
        errors.minStock = 'Min stock alert cannot exceed 6 digits (max 999,999)';
      }
    }

    if (trim(data.maxStock)) {
      const maxStockVal = parseNonNegativeInteger(data.maxStock);
      if (maxStockVal === null) {
        errors.maxStock = 'Enter a valid max stock capacity';
      } else if (maxStockVal > 999999) {
        errors.maxStock = 'Max stock capacity cannot exceed 6 digits (max 999,999)';
      }
    }
  }

  if (step === 3) {
    if (!trim(data.upc)) {
      errors.upc = 'UPC is required';
    } else if (data.upc.length > 30) {
      errors.upc = 'UPC cannot exceed 30 characters';
    }
    if (data.sku && data.sku.length > 30) {
      errors.sku = 'SKU cannot exceed 30 characters';
    }
    if (data.barcode && data.barcode.length > 30) {
      errors.barcode = 'Barcode cannot exceed 30 characters';
    }
    if (data.variants && data.variants.length > 100) {
      errors.variants = 'Variants list cannot exceed 100 characters';
    }
    if (data.weight && data.weight.length > 30) {
      errors.weight = 'Weight description cannot exceed 30 characters';
    }
    if (data.dimensions && data.dimensions.length > 30) {
      errors.dimensions = 'Dimensions description cannot exceed 30 characters';
    }
  }

  if (step === 4) {
    if (data.manufacturer && data.manufacturer.length > 80) {
      errors.manufacturer = 'Manufacturer name cannot exceed 80 characters';
    }
    if (data.supplier && data.supplier.length > 80) {
      errors.supplier = 'Supplier name cannot exceed 80 characters';
    }
    if (data.warranty && data.warranty.length > 50) {
      errors.warranty = 'Warranty information cannot exceed 50 characters';
    }
    if (data.notes && data.notes.length > 500) {
      errors.notes = 'Internal notes cannot exceed 500 characters';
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
  for (const step of [1, 2, 3, 4] as const) {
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
