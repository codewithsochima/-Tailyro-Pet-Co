
import { prisma } from "../src/lib/prisma.js";

type PetCategory = "dog" | "cat";

interface DemoProduct {
  id: string;
  pet: PetCategory;
  name: string;
  price: number;
  compareAt: number;
}

const demoProducts: DemoProduct[] = [
  { id: "3", pet: "dog", name: "Holiday Puzzle Dog Toy Set, 12 count", price: 12.5, compareAt: 24.99 },
  { id: "4", pet: "dog", name: "Plaid Bolster Dog Bed, Medium", price: 17.5, compareAt: 34.99 },
  { id: "5", pet: "dog", name: "Plush Squeaky Dog Toys, 4 count", price: 10, compareAt: 19.99 },
  { id: "6", pet: "dog", name: "Round Snowflake Dog Bed, Small", price: 15, compareAt: 29.99 },
  { id: "9", pet: "dog", name: "Adult Dry Dog Food, Chicken Recipe, 5 lb", price: 18.99, compareAt: 22.99 },
  { id: "10", pet: "dog", name: "Soft Training Dog Treats, 12 oz", price: 7.99, compareAt: 10.99 },
  { id: "11", pet: "dog", name: "Adjustable Dog Walking Harness", price: 16.99, compareAt: 21.99 },
  { id: "12", pet: "dog", name: "Reflective Dog Leash, 6 ft", price: 11.99, compareAt: 15.99 },
  { id: "13", pet: "dog", name: "Gentle Dog Shampoo, 16 oz", price: 8.99, compareAt: 12.99 },
  { id: "14", pet: "dog", name: "Raised Ceramic Dog Food Bowl", price: 13.99, compareAt: 17.99 },
  { id: "15", pet: "dog", name: "Interactive Treat Dispensing Dog Toy", price: 14.99, compareAt: 19.99 },
  { id: "16", pet: "dog", name: "Waterproof Dog Blanket", price: 19.99, compareAt: 25.99 },

  { id: "1", pet: "cat", name: "Sisal Cat Scratching Post with Toy, 21 in", price: 28, compareAt: 32.99 },
  { id: "2", pet: "cat", name: "Covered Cat Bed, Small", price: 25, compareAt: 39.99 },
  { id: "7", pet: "cat", name: "Soft Fleece Cat Blanket", price: 6.5, compareAt: 12.99 },
  { id: "8", pet: "cat", name: "Feather Wand Cat Toy, 3 count", price: 8, compareAt: 11.99 },
  { id: "17", pet: "cat", name: "Adult Dry Cat Food, Salmon Recipe, 3 lb", price: 16.99, compareAt: 20.99 },
  { id: "18", pet: "cat", name: "Crunchy Cat Treats, Chicken, 6 oz", price: 5.99, compareAt: 8.99 },
  { id: "19", pet: "cat", name: "Clumping Cat Litter, 10 lb", price: 12.99, compareAt: 16.99 },
  { id: "20", pet: "cat", name: "Covered Cat Litter Box", price: 22.99, compareAt: 29.99 },
  { id: "21", pet: "cat", name: "Multi-Level Cat Tree with Scratching Posts", price: 49.99, compareAt: 64.99 },
  { id: "22", pet: "cat", name: "Interactive Cat Ball Toy Set", price: 9.99, compareAt: 13.99 },
  { id: "23", pet: "cat", name: "Ceramic Cat Food and Water Bowl Set", price: 14.99, compareAt: 18.99 },
  { id: "24", pet: "cat", name: "Cozy Plush Cat Tunnel", price: 18.99, compareAt: 24.99 },
];

async function main() {
  const categories = {
    dog: await prisma.category.upsert({
      where: { slug: "dog" },
      update: {},
      create: {
        name: "Dog",
        slug: "dog",
        isActive: false,
      },
    }),
    cat: await prisma.category.upsert({
      where: { slug: "cat" },
      update: {},
      create: {
        name: "Cat",
        slug: "cat",
        isActive: false,
      },
    }),
  };

  for (const item of demoProducts) {
    const slug = `demo-product-${item.id}`;
    const sku = `TAILYRO-DEMO-${item.id}`;

    const product = await prisma.product.upsert({
      where: { slug },
      update: {
        name: item.name,
        brand: "Tailyro",
        isActive: false,
        isFeatured: false,
      },
      create: {
        name: item.name,
        slug,
        brand: "Tailyro",
        categoryId: categories[item.pet].id,
        isActive: false,
        isFeatured: false,
      },
    });

    await prisma.productVariant.upsert({
      where: { sku },
      update: {
        price: item.price,
        compareAtPrice: item.compareAt,
        stockQuantity: 0,
        isActive: false,
        cjProductId: null,
        cjVariantId: null,
      },
      create: {
        productId: product.id,
        sku,
        name: "Default",
        price: item.price,
        compareAtPrice: item.compareAt,
        stockQuantity: 0,
        isActive: false,
      },
    });
  }

  console.log(`Prepared ${demoProducts.length} inactive demo products.`);
}

main()
  .catch((error) => {
    console.error("Product seed failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
