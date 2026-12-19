import { apiClient } from "./client";
import { unwrapApiData } from "@utils/apiResponse";

/** Products catalogue (`/api/products`, keys products.*). Read-only in the app. */

export type ProductKind = "goods" | "service";

export interface ProductVariant {
  id: string;
  name: string;
  sku?: string;
  barcode?: string;
  salePrice?: number | null;
  isActive?: boolean;
}

export interface Product {
  /** The company's own fields (custom fields): { key: value }. Shown read-only. */
  customFields?: Record<string, unknown>;
  id: string;
  name: string;
  sku?: string;
  kind: ProductKind;
  category?: string;
  unit?: string;
  description?: string;
  hsnSac?: string;
  gstRate: number;
  salePrice: number;
  priceIncludesTax?: boolean;
  mrp?: number | null;
  trackStock?: boolean;
  reorderLevel?: number | null;
  reorderEveryDays?: number | null;
  variants: ProductVariant[];
  isActive: boolean;
}

export interface ProductListParams {
  /** Search text (number, customer, product name). */
  q?: string;
  kind?: ProductKind;
  category?: string;
  limit?: number;
  offset?: number;
}

export interface ProductListResponse {
  products: Product[];
  total: number;
  hasMore: boolean;
  nextOffset: number | null;
  counts?: { goods: number; service: number; archived: number };
  categories?: string[];
}

export interface ProductPrice {
  unitPrice: number;
  source?: string;
  priceListName?: string;
}

export async function listProducts(params: ProductListParams = {}): Promise<ProductListResponse> {
  const res = await apiClient.get("/products", {
    params: { status: "active", limit: 50, ...params }
  });
  const data = unwrapApiData<ProductListResponse>(res.data);
  return { ...data, products: data.products ?? [] };
}

export async function getProduct(id: string): Promise<Product> {
  const res = await apiClient.get(`/products/${id}`);
  return unwrapApiData<{ product: Product }>(res.data).product;
}

/** The variant's own price, or the product price. */
export function variantPrice(product: Product, variant?: ProductVariant | null): number {
  if (variant && variant.salePrice != null) return variant.salePrice;
  return product.salePrice;
}
