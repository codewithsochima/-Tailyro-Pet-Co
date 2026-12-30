
import { useEffect, useState } from 'react';

interface PhotoProps {
  file: string;
  alt: string;
  className?: string;
}

const photoLibrary: Record<string, string> = {
  'hero-dog.jpg':
    'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=1400&q=85',
  'hero-cat.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=1400&q=85',
  'product-1.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-2.jpg':
    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=700&q=85',
  'product-3.jpg':
    'https://images.unsplash.com/photo-1544568100-847a948585b9?w=700&q=85',
  'product-4.jpg':
    'https://images.unsplash.com/photo-1541599540903-216a46ca1dc0?w=700&q=85',
  'product-5.jpg':
    'https://images.unsplash.com/photo-1535294435445-d7249524ef2e?w=700&q=85',
  'product-6.jpg':
    'https://images.unsplash.com/photo-1551717743-49959800b1f6?w=700&q=85',
  'product-7.jpg':
    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?w=700&q=85',
  'product-8.jpg':
    'https://images.unsplash.com/photo-1513360371669-4adf3dd7dff8?w=700&q=85',
};

const dogFallback =
  'https://images.unsplash.com/photo-1543466835-00a7907e9de1?w=900&q=85';

const catFallback =
  'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=900&q=85';

const catPhotos = new Set([
  'hero-cat.jpg',
  'product-1.jpg',
  'product-2.jpg',
  'product-7.jpg',
  'product-8.jpg',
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
