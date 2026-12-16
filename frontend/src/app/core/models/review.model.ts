export interface ProductReview {
  id: number;
  productId: number;
  userId: number;
  userName: string;
  rating: number;
  comment: string;
  imageUrl: string | null;
  createdAt: string;
}

export interface ProductReviewsPage {
  productId: number;
  productName: string;
  averageRating: number;
  totalReviews: number;
  ratingBreakdown: Record<string, number>;
  reviews: ProductReview[];
  page: number;
  size: number;
  totalPages: number;
  last: boolean;
}
