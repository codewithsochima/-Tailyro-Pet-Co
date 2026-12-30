
export type Pet = 'dog' | 'cat';

export interface Product {
  id: string;
  brand: string;
  name: string;
  pet: Pet;
  price: number;
  compareAt: number;
  image: string;
}

const p = (
  id: string,
  pet: Pet,
  name: string,
  price: number,
  compareAt: number
): Product => ({
  id,
  pet,
  brand: 'Tailyro',
  name,
  price,
  compareAt,
  image: `product-${id}.jpg`,
});

export const products: Product[] = [
  p('1', 'cat', 'Sisal Cat Scratching Post with Toy, 21 in', 28, 32.99),
  p('2', 'cat', 'Covered Cat Bed, Small', 25, 39.99),
  p('3', 'dog', 'Holiday Puzzle Dog Toy Set, 12 count', 12.5, 24.99),
  p('4', 'dog', 'Plaid Bolster Dog Bed, Medium', 17.5, 34.99),
  p('5', 'dog', 'Plush Squeaky Dog Toys, 4 count', 10, 19.99),
  p('6', 'dog', 'Round Snowflake Dog Bed, Small', 15, 29.99),
  p('7', 'cat', 'Soft Fleece Cat Blanket', 6.5, 12.99),
  p('8', 'cat', 'Feather Wand Cat Toy, 3 count', 8, 11.99),
];

export const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(n);

export const menu: Record<Pet, string[]> = {
  dog: ['Food', 'Treats', 'Toys', 'Beds', 'Walking', 'Grooming', 'Health', 'Clothing'],
  cat: ['Food', 'Treats', 'Litter', 'Toys', 'Scratchers', 'Trees', 'Beds', 'Health'],
};
