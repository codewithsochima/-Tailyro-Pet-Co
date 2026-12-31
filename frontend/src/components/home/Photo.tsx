
import { useEffect, useState } from 'react';

interface PhotoProps {
  file: string;
  alt: string;
  className?: string;
}

const dogFallback =
  'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=900&q=85';

const catFallback =
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=900&q=85';

const photoLibrary: Record<string, string> = {
  'hero-dog.jpg':
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=1400&q=85',
  'hero-cat.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=1400&q=85',

  // CAT PRODUCTS
  'product-1.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-2.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-7.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-8.jpg':
    'https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?w=700&q=85',
  'product-17.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-18.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-19.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-20.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-21.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-22.jpg':
    'https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?w=700&q=85',
  'product-23.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-24.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',

  // DOG PRODUCTS
  'product-3.jpg':
    'https://images.unsplash.com/photo-1544568100-847a948585b9?w=700&q=85',
  'product-4.jpg':
    'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?w=700&q=85',
  'product-5.jpg':
    'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?w=700&q=85',
  'product-6.jpg':
    'https://images.unsplash.com/photo-1551717743-49959800b1f6?w=700&q=85',
  'product-9.jpg':
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=700&q=85',
  'product-10.jpg':
    'https://images.unsplash.com/photo-1582798358481-d199fb7347bb?w=700&q=85',
  'product-11.jpg':
    'https://images.unsplash.com/photo-1551717743-49959800b1f6?w=700&q=85',
  'product-12.jpg':
    'https://images.unsplash.com/photo-1544568100-847a948585b9?w=700&q=85',
  'product-13.jpg':
    'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?w=700&q=85',
  'product-14.jpg':
    'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?w=700&q=85',
  'product-15.jpg':
    'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?w=700&q=85',
  'product-16.jpg':
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=700&q=85',
};

const catPhotos = new Set([
  'hero-cat.jpg',
  'product-1.jpg',
  'product-2.jpg',
  'product-7.jpg',
  'product-8.jpg',
  'product-17.jpg',
  'product-18.jpg',
  'product-19.jpg',
  'product-20.jpg',
  'product-21.jpg',
  'product-22.jpg',
  'product-23.jpg',
  'product-24.jpg',
]);

export default function Photo({
  file,
  alt,
  className = '',
}: PhotoProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [file]);

  const imageUrl = photoLibrary[file] ?? dogFallback;
  const fallbackPhoto = catPhotos.has(file) ? catFallback : dogFallback;

  return (
    <img
      src={failed ? fallbackPhoto : imageUrl}
      alt={alt}
      className={className}
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}
