export interface Product {
  id: number;
  name: string;
  category: string;
  description: string | null;
  price: number;
  stock: number;
  vendorId: number | null;
  vendorName: string | null;
  imageUrl: string | null;
  ratingAverage: number;
  reviewCount: number;
  isActive: boolean;
}

export interface SpringPage<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  number: number;
  size: number;
  numberOfElements: number;
  first: boolean;
  last: boolean;
  empty: boolean;
}

export interface ProductQuery {
  page: number;
  size: number;
  category?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  inStock?: boolean;
  sort?: string;
}
