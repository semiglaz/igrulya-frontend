import type { Cart, Category, CheckoutRequest, CreatedOrder, PaymentLink, ProductPage, TokenResponse, User } from "./types";

export const API_BASE = "/api/backend/api/v1";

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include", cache: "no-store" });
  if (!response.ok) {
    let message = `Ошибка API (${response.status})`;
    try { const body = await response.json(); message = typeof body.detail === "string" ? body.detail : message; } catch { /* response without JSON */ }
    throw new Error(message);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export function getCategories() { return request<Category[]>("/catalog/categories"); }
export function getProducts(params: { q?: string; page?: number; page_size?: number } = {}) {
  const query = new URLSearchParams();
  if (params.q) query.set("q", params.q);
  query.set("page", String(params.page ?? 1)); query.set("page_size", String(params.page_size ?? 20));
  return request<ProductPage>(`/catalog/products?${query.toString()}`);
}
export const login = (identifier: string, password: string) => request<TokenResponse>("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password }) });
export const register = (payload: { email: string; phone?: string; password: string; password_confirm: string; first_name: string; last_name: string; referral_code?: string; privacy_policy_accepted: boolean; pdn_transfer_accepted: boolean; marketing_consent_accepted?: boolean }) => request<{registered:boolean;email:string;verification_required:boolean;message:string}>("/auth/register", { method: "POST", body: JSON.stringify(payload) });
export const refresh = () => request<TokenResponse>("/auth/refresh", { method: "POST" });
export const logout = () => request<void>("/auth/logout", { method: "POST" });
export const verifyEmail = (token:string) => request<{verified:boolean;message:string}>("/auth/email/verify",{method:"POST",body:JSON.stringify({token})});
export const resendVerification = (email:string) => request<{message:string}>("/auth/email/resend",{method:"POST",body:JSON.stringify({email})});
export const requestPasswordReset = (email:string) => request<{message:string}>("/auth/password/forgot",{method:"POST",body:JSON.stringify({email})});
export const resetPassword = (token:string,password:string,password_confirm:string) => request<{reset:boolean;message:string}>("/auth/password/reset",{method:"POST",body:JSON.stringify({token,password,password_confirm})});
export const getMe = (token: string) => request<User>("/auth/me", {}, token);
export const getCart = (token: string) => request<Cart>("/cart", {}, token);
export const addCartItem = (token: string, productId: string, quantity = 1) => request<Cart>("/cart/items", { method: "POST", body: JSON.stringify({ product_id: productId, quantity }) }, token);
export const updateCartItem = (token: string, itemId: string, quantity: number) => request<Cart>(`/cart/items/${itemId}`, { method: "PATCH", body: JSON.stringify({ quantity }) }, token);
export const removeCartItem = (token: string, itemId: string) => request<void>(`/cart/items/${itemId}`, { method: "DELETE" }, token);

export type PromoPreview = { promo_code: string; discount_type: string; discount_value: string; subtotal: string; discount_total: string; grand_total: string; currency: string; message: string };
export const previewPromoCode = (token: string, promoCode: string) =>
  request<PromoPreview>("/checkout/promo-preview", { method: "POST", body: JSON.stringify({ promo_code: promoCode }) }, token);

export const createOrder = (token: string, payload: CheckoutRequest) =>
  request<CreatedOrder>("/checkout", { method: "POST", body: JSON.stringify(payload) }, token);
export const createOrderPayment = (token: string, orderId: string) =>
  request<PaymentLink>(`/payments/orders/${orderId}`, { method: "POST" }, token);
export const getPaymentReturnStatus = (orderId: string) =>
  request<import("./types").PaymentReturnStatus>(`/payments/return-status/${orderId}`);

import type { AddressPayload, OrderDetails, OrderPayment, OrderSummary, UserAddress } from "./types";
export const getMyAddresses = (token: string) => request<UserAddress[]>("/users/addresses", {}, token);
export const getMyLoyaltyReferral = (token: string) => request<import("./types").LoyaltyReferralSummary>("/users/loyalty-referrals", {}, token);
export const getMarketingConsent = (token: string) => request<{enabled:boolean;version:string|null;updated_at:string|null}>("/users/consents/marketing", {}, token);
export const updateMarketingConsent = (token: string, enabled: boolean) => request<{enabled:boolean;version:string;updated_at:string}>("/users/consents/marketing", {method:"PUT",body:JSON.stringify({enabled})}, token);
export const getMyProfile = (token: string) => request<{id:string;email:string|null;phone:string|null;first_name:string|null;last_name:string|null;is_email_verified:boolean;is_phone_verified:boolean}>("/users/profile", {}, token);
export const updateMyProfile = (token: string, payload: {email?: string|null; phone?: string|null; first_name?: string|null; last_name?: string|null}) =>
  request<{id:string;email:string|null;phone:string|null;first_name:string|null;last_name:string|null;is_email_verified:boolean;is_phone_verified:boolean}>("/users/me", {method:"PATCH",body:JSON.stringify(payload)}, token);
export const getOrderReviewedProducts = (token: string, orderId: string) =>
  request<{reviewed_product_ids:string[]}>(`/users/orders/${orderId}/reviews`, {}, token);
export const submitOrderReview = (token: string, orderId: string, payload: {product_id:string;rating:number;text:string;media_urls?:string[];publication_consent?:{display_name:boolean;review_text:boolean;photos:boolean;videos:boolean};dissemination_consent_accepted?:boolean;public_display_name?:string|null}) =>
  request<{id:string;rating:number;text:string;media:unknown[];moderation_status:string;created_at:string}>(`/users/orders/${orderId}/reviews`, {method:"POST",body:JSON.stringify(payload)}, token);
export async function uploadReviewMedia(token:string,orderId:string,productId:string,file:File){
  const form=new FormData();form.append("file",file);
  const response=await fetch(`${API_BASE}/users/orders/${orderId}/reviews/media?product_id=${encodeURIComponent(productId)}`,{method:"POST",headers:{Authorization:`Bearer ${token}`,Accept:"application/json"},body:form,credentials:"include",cache:"no-store"});
  if(!response.ok){let message=`Не удалось загрузить файл (${response.status})`;try{const body=await response.json();if(typeof body.detail==="string")message=body.detail}catch{}throw new Error(message)}
  return response.json() as Promise<{object_key:string;url:string;content_type:string;size_bytes:number}>;
}
export const withdrawReviewPublication = (token:string,orderId:string,productId:string) => request<{withdrawn:boolean;message:string}>(`/users/orders/${orderId}/reviews/${productId}/withdraw-publication`, {method:"POST"}, token);
export const getProductReviews = (productId: string) =>
  request<{total:number;average_rating:number|null;items:import("./types").ProductReview[]}>(`/catalog/products/${productId}/reviews`);

export const createMyAddress = (token: string, payload: AddressPayload) => request<UserAddress>("/users/addresses", { method: "POST", body: JSON.stringify(payload) }, token);
export const updateMyAddress = (token: string, id: string, payload: Partial<AddressPayload>) => request<UserAddress>(`/users/addresses/${id}`, { method: "PATCH", body: JSON.stringify(payload) }, token);
export const deleteMyAddress = (token: string, id: string) => request<void>(`/users/addresses/${id}`, { method: "DELETE" }, token);
export const getMyOrders = (token: string, page = 1, pageSize = 20) => request<{items: OrderSummary[]; page: number; page_size: number; total: number}>(`/users/orders?page=${page}&page_size=${pageSize}`, {}, token);
export const getMyOrder = (token: string, id: string) => request<OrderDetails>(`/users/orders/${id}`, {}, token);
export const cancelMyOrder = (token: string, id: string) => request<{id:string;status:string;payment_status:string;refund_required:boolean;message:string}>(`/users/orders/${id}/cancel`, {method:"POST"}, token);

export const getOrderPayments = (token: string, orderId: string) => request<OrderPayment[]>(`/payments/orders/${orderId}`, {}, token);

import type { PickupPointsResponse } from "./types";
export function getPickupPoints(params: { north: number; east: number; south: number; west: number; zoom: number; services: string; center_lat?: number; center_lng?: number }) {
  const query = new URLSearchParams({
    north: String(params.north), east: String(params.east), south: String(params.south),
    west: String(params.west), zoom: String(params.zoom), services: params.services,
  });
  if (params.center_lat !== undefined) query.set("center_lat", String(params.center_lat));
  if (params.center_lng !== undefined) query.set("center_lng", String(params.center_lng));
  return request<PickupPointsResponse>(`/shipping/pickup-points?${query.toString()}`);
}

// Convert API media paths to the public API host even if a response contains a stale/relative URL.
export function resolveMediaUrl(value: string | null | undefined, objectKey?: string): string | null {
  if (!value && !objectKey) return null;
  const base = API_BASE.replace(/\/api\/v1\/?$/, "");
  const key = objectKey || (value || "").split("/media/").pop() || "";
  if (key && (objectKey || (value || "").includes("/media/"))) {
    return `${base}/media/${key.split("/").map(encodeURIComponent).join("/")}`;
  }
  if (!value) return null;
  if (/^https?:\/\//i.test(value)) return value;
  return `${base}/${value.replace(/^\//, "")}`;
}
