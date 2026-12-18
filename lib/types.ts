export type Category = { id: string; name: string; slug: string; description: string | null; parent_id: string | null };
export type ProductImage = { object_key: string; image_url: string | null; alt_text: string | null; sort_order: number; content_type?: string | null };
export type Product = { id: string; name: string; article: string | null; description: string | null; retail_price: string | number; old_price?: string | number | null; discount_percent?: number | null; currency: string; category_id: string | null; images: ProductImage[] };
export type ProductPage = { items: Product[]; page: number; page_size: number; total: number };
export type User = { id: string; email: string | null; phone: string | null; is_email_verified: boolean; is_phone_verified: boolean; is_active: boolean };
export type CartItem = { cart_item_id: string; product_id: string; name: string; article: string | null; is_archived?: boolean; image_object_key?: string | null; image_url?: string | null; image_content_type?: string | null; image_alt_text?: string | null; unit_price: string; quantity: number; line_total: string; available_quantity: number; is_available: boolean };
export type Cart = { items: CartItem[]; items_count: number; subtotal: string; currency: string };
export type TokenResponse = { access_token: string; token_type: string; expires_in: number };

export type CheckoutRequest = {
  recipient_name: string;
  phone: string;
  email: string;
  delivery_provider: "cdek" | "ozon" | "fivepost";
  delivery_point_code?: string;
  delivery_address?: { full_address?: string; pickup_point?: { code: string; provider: string; id?: string; mdm_code?: string; provider_name?: string; name: string; address: string; city?: string; work_time?: string; lat?: number; lng?: number; latitude?: number; longitude?: number } };
  promo_code?: string;
  bonus_amount?: string;
};
export type CreatedOrder = {
  order_id: string; order_number: string; status: string; payment_status: string;
  subtotal: string; discount_total?: string; bonus_spent_total?: string; delivery_total: string; grand_total: string; currency: string;
  reservation_expires_at: string; reservation_minutes: number; message: string;
};
export type PaymentLink = { payment_id: string; confirmation_url: string; status: string; reused: boolean };
export type PaymentReturnStatus = {
  order_id: string;
  order_status: string;
  payment_status: string;
  provider_status: string | null;
  paid: boolean;
  confirmed: boolean;
};

export type UserAddress = {
  id: string; title: string; recipient_name: string; phone: string; country: string;
  region: string | null; city: string; postal_code: string | null; address_line: string; is_default: boolean;
};
export type AddressPayload = Omit<UserAddress, "id">;
export type OrderSummary = {
  id: string; order_number: string; status: string; payment_status: string;
  grand_total: string; currency: string; created_at: string;
};
export type OrderDetails = {
  id: string; order_number: string; status: string; payment_status: string; can_cancel?: boolean;
  subtotal: string; discount_total: string; delivery_total: string; grand_total: string;
  currency: string; delivery_provider: string | null; delivery_point_code: string | null;
  delivery_address: string | Record<string, unknown> | null; reservation_expires_at: string | null; created_at: string;
  items: Array<{ product_id: string | null; name: string; article: string | null; unit_price: string; quantity: number; line_total: string }>;
  status_history: Array<{ status: string; comment: string | null; created_at: string }>;
};

export type OrderPayment = {
  payment_id: string;
  status: string;
  amount: string;
  currency: string;
  confirmation_url: string | null;
  created_at: string;
};

export type PickupPoint = {
  code: string; service_code: "cdek" | "ozon" | "fivepost"; service_name: string;
  name: string; address: string; city?: string; latitude: number | string; longitude: number | string;
  work_time?: string; phone?: string; description?: string; is_cluster?: boolean;
  points_count?: number; stale?: boolean;
};
export type PickupPointsResponse = {
  points: PickupPoint[];
  services: Array<{ code: "cdek" | "ozon" | "fivepost"; name: string; available: boolean; ready?: boolean; count?: number; reason?: string; checkout_enabled?: boolean; checkout_reason?: string; stale?: boolean }>;
};


export type LoyaltyReferralSummary = {
  referral_code: string;
  loyalty_level: string;
  loyalty_percent: string;
  bonus_balance: string;
  invited_count: number;
  promo_codes_count: number;
  referrer_discount_percent: string;
  invited_discount_percent: string;
  promo_codes: {
    id: string;
    code: string;
    discount_percent: string;
    promo_type: string;
    is_used: boolean;
    is_active: boolean;
    created_at: string;
  }[];
};

export type ProductReview = { id: string; rating: number; text: string; author: string; created_at: string; media?: {url:string;type:"image"|"video"}[]; verified_purchase?: boolean };
