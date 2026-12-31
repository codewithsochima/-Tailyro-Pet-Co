
import type { Product, Pet } from "../data/home";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

interface BackendVariant {
  id: string;
  price: string | number;
  compareAtPrice: string | number | null;
  stockQuantity: number;
  isActive: boolean;
}

interface BackendImage {
  imageUrl: string;
}

interface BackendProduct {
  id: string;
  slug: string;
  name: string;
  brand: string | null;
  category: {
    slug: string;
  };
  variants: BackendVariant[];
  images: BackendImage[];
}

interface ProductsResponse {
  success: boolean;
  products: BackendProduct[];
}

export interface StoreProduct extends Product {
  variantId: string;
  stockQuantity: number;
}

export async function fetchProducts(): Promise<StoreProduct[]> {
  const response = await fetch(`${API_BASE_URL}/api/products`);

  if (!response.ok) {
    throw new Error("Unable to retrieve products from Tailyro.");
  }

  const data: ProductsResponse = await response.json();

  if (!data.success || !Array.isArray(data.products)) {
    throw new Error("The product response from Tailyro is invalid.");
  }

  return data.products.flatMap((item) => {
    const pet = item.category.slug.toLowerCase();

    if (pet !== "dog" && pet !== "cat") {
      return [];
    }

    const variant = item.variants.find(
      (entry) => entry.isActive && entry.stockQuantity > 0
    );

    if (!variant) {
      return [];
    }

    const product: StoreProduct = {
      id: item.slug,
      brand: item.brand || "Tailyro",
      name: item.name,
      pet: pet as Pet,
      price: Number(variant.price),
      compareAt: Number(variant.compareAtPrice ?? variant.price),
      image: item.images[0]?.imageUrl || "",
      variantId: variant.id,
      stockQuantity: variant.stockQuantity,
    };

    return [product];
  });
}

export async function fetchProductBySlug(
  slug: string
): Promise<StoreProduct> {
  const response = await fetch(
    `${API_BASE_URL}/api/products/${encodeURIComponent(slug)}`
  );

  if (!response.ok) {
    throw new Error("Product not found or unavailable.");
  }

  const data: { success: boolean; product: BackendProduct } =
    await response.json();

  if (!data.success || !data.product) {
    throw new Error("Invalid product response.");
  }

  const item = data.product;
  const pet = item.category.slug.toLowerCase();

  if (pet !== "dog" && pet !== "cat") {
    throw new Error("Invalid product category.");
  }

  const variant = item.variants.find(
    (entry) => entry.isActive && entry.stockQuantity > 0
  );

  if (!variant) {
    throw new Error("This product is currently unavailable.");
  }

  return {
    id: item.slug,
    brand: item.brand || "Tailyro",
    name: item.name,
    pet: pet as Pet,
    price: Number(variant.price),
    compareAt: Number(variant.compareAtPrice ?? variant.price),
    image: item.images[0]?.imageUrl || "",
    variantId: variant.id,
    stockQuantity: variant.stockQuantity,
  };
}
