export type OrderItemStatus =
  | 'PLACED'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export const ORDER_ITEM_STATUSES: OrderItemStatus[] = [
  'PLACED',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED'
];

export type WebhookEvent = 'ORDER_PLACED' | 'STOCK_LOW' | 'ORDER_CANCELLED';

export const WEBHOOK_EVENTS: WebhookEvent[] = ['ORDER_PLACED', 'STOCK_LOW', 'ORDER_CANCELLED'];

export interface VendorDashboard {
  totalProducts: number;
  lowStockAlerts: number;
  pendingOrders: number;
  totalRevenue: number;
}

export interface VendorProfile {
  id: number;
  businessName: string;
  supportEmail: string;
  logoUrl: string | null;
}

export interface VendorProfileRequest {
  businessName: string;
  supportEmail: string;
  logoUrl: string | null;
}

export interface ProductRequest {
  name: string;
  category: string;
  description: string;
  price: number;
  stock: number;
  imageUrl: string;
}

export interface VendorOrderItem {
  id: number;
  orderId: number;
  customerEmail: string;
  productId: number;
  productName: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  status: OrderItemStatus;
  allowedTransitions: OrderItemStatus[];
  orderedAt: string;
  updatedAt: string;
}

export interface CsvImportReport {
  totalRows: number;
  successCount: number;
  failedCount: number;
  errors: { rowNumber: number; productName: string; message: string }[];
}

export interface Webhook {
  id: number;
  targetUrl: string;
  events: WebhookEvent[];
  active: boolean;
  secret: string;
  createdAt: string;
}

export interface NewOrderNotification {
  orderId: number;
  products: string[];
  total: number;
  placedAt: string;
}
