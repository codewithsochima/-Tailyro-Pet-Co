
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
  // DOG PRODUCTS
  p('3', 'dog', 'Holiday Puzzle Dog Toy Set, 12 count', 12.5, 24.99),
  p('4', 'dog', 'Plaid Bolster Dog Bed, Medium', 17.5, 34.99),
  p('5', 'dog', 'Plush Squeaky Dog Toys, 4 count', 10, 19.99),
  p('6', 'dog', 'Round Snowflake Dog Bed, Small', 15, 29.99),
  p('9', 'dog', 'Adult Dry Dog Food, Chicken Recipe, 5 lb', 18.99, 22.99),
  p('10', 'dog', 'Soft Training Dog Treats, 12 oz', 7.99, 10.99),
  p('11', 'dog', 'Adjustable Dog Walking Harness', 16.99, 21.99),
  p('12', 'dog', 'Reflective Dog Leash, 6 ft', 11.99, 15.99),
  p('13', 'dog', 'Gentle Dog Shampoo, 16 oz', 8.99, 12.99),
  p('14', 'dog', 'Raised Ceramic Dog Food Bowl', 13.99, 17.99),
  p('15', 'dog', 'Interactive Treat Dispensing Dog Toy', 14.99, 19.99),
  p('16', 'dog', 'Waterproof Dog Blanket', 19.99, 25.99),

  // CAT PRODUCTS
  p('1', 'cat', 'Sisal Cat Scratching Post with Toy, 21 in', 28, 32.99),
  p('2', 'cat', 'Covered Cat Bed, Small', 25, 39.99),
  p('7', 'cat', 'Soft Fleece Cat Blanket', 6.5, 12.99),
  p('8', 'cat', 'Feather Wand Cat Toy, 3 count', 8, 11.99),
  p('17', 'cat', 'Adult Dry Cat Food, Salmon Recipe, 3 lb', 16.99, 20.99),
  p('18', 'cat', 'Crunchy Cat Treats, Chicken, 6 oz', 5.99, 8.99),
  p('19', 'cat', 'Clumping Cat Litter, 10 lb', 12.99, 16.99),
  p('20', 'cat', 'Covered Cat Litter Box', 22.99, 29.99),
  p('21', 'cat', 'Multi-Level Cat Tree with Scratching Posts', 49.99, 64.99),
  p('22', 'cat', 'Interactive Cat Ball Toy Set', 9.99, 13.99),
  p('23', 'cat', 'Ceramic Cat Food and Water Bowl Set', 14.99, 18.99),
  p('24', 'cat', 'Cozy Plush Cat Tunnel', 18.99, 24.99),
];

export const money = (n: number) =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
  }).format(n);

export const menu: Record<Pet, string[]> = {
  dog: [
    'Food',
    'Treats',
    'Toys',
    'Beds',
    'Walking',
    'Grooming',
    'Health',
    'Clothing',
  ],
  cat: [
    'Food',
    'Treats',
    'Litter',
    'Toys',
    'Scratchers',
    'Trees',
    'Beds',
    'Health',
  ],
};
