export const API_BASE = "/api/backend/api/v1";

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) { super(message); this.status = status; }
}

async function request<T>(path: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include", cache: "no-store" });
  if (!response.ok) {
    let message = `Ошибка API (${response.status})`;
    try { const body = await response.json(); if (typeof body.detail === "string") message = body.detail; } catch { /* empty or non-JSON response */ }
    throw new ApiError(message, response.status);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export type TokenResponse = { access_token: string; token_type?: string; expires_in: number };
export type StaffMfaSetup = { secret: string; otpauth_uri: string };
export type StaffMfaSetupComplete = TokenResponse & { recovery_codes: string[] };
export type Dashboard = { products_total: number; active_categories: number; active_warehouses: number };

export type LoyaltyAccountAdmin = { user_id:string; email:string|null; phone:string|null; first_name:string|null; last_name:string|null; account_id:string|null; balance:string; level:string; referrals_count:number };
export type AdminReferral = { id:string; referral_code:string; status:string; created_at:string; referrer:{id:string;email:string|null;phone:string|null}; invited:{id:string;email:string|null;phone:string|null} };
export type CashbackRate = { rate: string };
export type PromoCodeAdmin = { id:string; code:string; discount_type:"percent"|"amount"; discount_value:string; starts_at:string; ends_at:string; is_active:boolean; is_used:boolean; usage_count:number; used_order_id:string|null; created_at:string };
export type PromoCodeAdminPayload = { code:string; discount_type:"percent"|"amount"; discount_value:string; starts_at:string; ends_at:string; is_active:boolean };
export type Category = { id: string; name: string; slug: string; description: string | null; parent_id: string | null; sort_order: number; is_active: boolean };
export type ProductImage = { id: string; object_key: string; image_url: string; alt_text: string | null; sort_order: number; content_type: string | null };
export type Product = { id: string; name: string; article: string | null; description: string | null; category_id: string | null; retail_price: string; old_price: string | null; discount_percent?: number | null; purchase_price: string | null; weight_grams: number | null; length_cm: string | null; width_cm: string | null; height_cm: string | null; currency: string; is_active: boolean; is_archived: boolean; archived_at: string | null; images: ProductImage[] };
export type Page<T> = { items: T[]; page: number; page_size: number; total: number };
export type ProductPayload = { name: string; article: string | null; description: string | null; category_id: string | null; retail_price: string; old_price: string | null; purchase_price: string | null; weight_grams: number | null; length_cm: string | null; width_cm: string | null; height_cm: string | null; currency: string; is_active: boolean };
export type CategoryPayload = { name: string; slug: string; description: string | null; parent_id: string | null; sort_order: number; is_active: boolean };
export type Warehouse = { id: string; name: string; code: string; is_active: boolean };
export type StockBalance = { warehouse_id: string; warehouse: string; product_id: string; product: string; quantity: number; reserved_quantity: number; available_quantity: number };
export type StockAdjustmentPayload = { warehouse_id: string; product_id: string; quantity_delta: number; comment: string };
export type StockAdjustmentResult = { warehouse_id: string; product_id: string; quantity: number; reserved_quantity: number; available_quantity: number };
export type StockMovement = { id: string; warehouse_id: string; warehouse: string; product_id: string; product: string; movement_type: string; quantity_delta: number; comment: string | null; created_at: string | null };
export type OrderStatus = "new" | "awaiting_payment" | "paid" | "processing" | "packed" | "in_transit" | "ready_for_pickup" | "ready_to_ship" | "shipped" | "completed" | "cancelled" | "waiting_restock";
export type PaymentStatus = "pending" | "succeeded" | "canceled" | "failed" | "partially_refunded" | "refunded";
export type OrderRow = { id: string; order_number: string; status: OrderStatus; payment_status: PaymentStatus; customer_name: string; customer_phone: string; grand_total: string; currency: string; created_at: string };
export type OrderDetails = {
  id: string; order_number: string; user_id: string; status: OrderStatus; payment_status: PaymentStatus;
  subtotal: string; discount_total: string; delivery_total: string; grand_total: string; currency: string;
  customer: { name: string; phone: string; email: string | null };
  delivery: { provider: string | null; point_code: string | null; address: unknown };
  shipments: { id: string; provider: string; provider_shipment_id: string | null; tracking_number: string | null; status: string; cost: string | null; sender_pickup_point_snapshot?: Record<string,unknown> | null; auto_dispatch_status?: string; auto_dispatch_attempts?: number; auto_dispatch_error?: string | null; auto_dispatch_updated_at?: string | null; fivepost_supply_id?: string | null; fivepost_supply_number?: string | null; fivepost_supply_status?: string | null; fivepost_supply_submission_status?: string | null; events: { status: string; description: string | null; location: string | null; event_time: string | null }[] }[];
  reservation_expires_at: string | null; created_at: string; promo_code?: string | null;
  items: { product_id: string | null; name: string; article: string | null; unit_price: string; quantity: number; line_total: string }[];
  status_history: { old_status: string | null; new_status: string; comment: string | null; created_at: string }[];
};
export type PreparedShipmentData = { order_id:string; order_number:string; provider_selected_at_checkout:string|null; payment_status:string; recipient:Record<string,unknown>; sender:Record<string,string|null>; items:Record<string,unknown>[]; parcel_estimate:Record<string,unknown>; sender_handover?:{mode:string;selected:boolean;required_for_carrier_request:boolean;description:string}; ready_for_carrier_request:boolean; missing_product_dimensions:Record<string,unknown>[]; missing_sender_fields:string[]; note:string };
export type OrderPayment = {
  id: string; provider: string; provider_payment_id: string | null; status: PaymentStatus;
  amount: string; currency: string; created_at: string;
  refunds: { id: string; provider_refund_id: string | null; status: string; amount: string; reason: string | null; created_at: string }[];
};

export type Customer = { id: string; name: string | null; phone: string | null; email: string | null; is_active: boolean; is_phone_verified: boolean; is_email_verified: boolean; created_at: string; orders_count: number; last_order_at: string | null };
export type CustomerAddress = { id: string; title: string; recipient_name: string; phone: string; country: string; region: string | null; city: string; postal_code: string | null; address_line: string; is_default: boolean };
export type CustomerDetails = { id: string; name: string | null; first_name: string | null; last_name: string | null; phone: string | null; email: string | null; is_active: boolean; is_phone_verified: boolean; is_email_verified: boolean; created_at: string; orders: { id: string; order_number: string; status: OrderStatus; payment_status: PaymentStatus; grand_total: string; currency: string; created_at: string }[]; addresses: CustomerAddress[] };

export type StaffMember = { staff_id: string; user_id: string; email: string | null; phone: string | null; is_active: boolean; two_factor_enabled: boolean; roles: string[]; created_at: string | null };
export type StaffRole = { name: string; description: string | null; permissions: { code: string; description: string | null }[] };
export type StaffCreatePayload = { email: string | null; phone: string | null; password: string; role_names: string[] };


export type FinanceSummary = { date_from: string; date_to: string; currency: string; gross_payments: string; successful_payments_count: number; paid_orders_count: number; refunds_total: string; successful_refunds_count: number; net_received: string; by_provider: { provider: string; amount: string }[]; daily: { date: string; amount: string }[]; receipts: { status: string; type: string; count: number }[]; limitations: string[] };

export type FiscalReceipt = { id: string; provider: string; receipt_type: string; status: string; provider_receipt_id: string | null; receipt_url: string | null; created_at: string };
export type RefundRow = { id:string; provider_refund_id:string|null; payment_id:string; provider_payment_id:string|null; provider:string; order_id:string; order_number:string; customer_name:string|null; customer_phone:string|null; amount:string; currency:string; status:string; reason:string|null; created_at:string; receipt:{status:string;url:string|null;created_at:string}|null };

export type AuditEntry = { id:string; actor_user_id:string|null; actor_email:string|null; actor_phone:string|null; action:string; entity_type:string; entity_id:string|null; details:Record<string,unknown>; ip_address:string|null; created_at:string|null };
export type AuditFilters = { q?:string; action?:string; entity_type?:string; actor_user_id?:string; date_from?:string; date_to?:string; page?:number; page_size?:number };
export type AuditActor = { user_id:string; email:string|null; phone:string|null; events_count:number };

export type RefundEligiblePayment = { payment_id:string; provider_payment_id:string; order_number:string; amount:string; currency:string; refunded_or_pending:string; remaining:string; customer_email:string|null; items:{order_item_id:string;name:string;article:string|null;unit_price:string;purchased_quantity:number;already_returned_quantity:number;available_quantity:number}[] };



export type AdminReview = {id:string;product_id:string;product_name:string;order_id:string;author:string;rating:number;text:string;media:{url:string;type:"image"|"video"}[];status:"pending"|"published"|"rejected";moderation_note:string|null;created_at:string};

export type SupportTicket = { id: number; number: string; created_at: string; first_message: string; status: "open" | "closed" };
export type SupportTicketPage = { items: SupportTicket[]; next_before_id: number | null };

export const api = {
  supportTickets: (token: string, before: number | null, signal?: AbortSignal) =>
    request<SupportTicketPage>(`/admin/support/tickets${before === null ? "" : `?before_id=${before}`}`, { signal }, token),
  login: (identifier: string, password: string, totp_code?: string) => request<TokenResponse>("/auth/login", { method: "POST", body: JSON.stringify({ identifier, password, totp_code }) }),
  startMfaSetup: (identifier: string, password: string) => request<StaffMfaSetup>("/auth/mfa/setup/start", { method: "POST", body: JSON.stringify({ identifier, password }) }),
  confirmMfaSetup: (identifier: string, password: string, code: string) => request<StaffMfaSetupComplete>("/auth/mfa/setup/confirm", { method: "POST", body: JSON.stringify({ identifier, password, code }) }),
  refresh: () => request<TokenResponse>("/auth/refresh", { method: "POST" }),
  logout: () => request<void>("/auth/logout", { method: "POST" }),
  dashboard: (token: string) => request<Dashboard>("/admin/dashboard", {}, token),
  reviews: (token:string,status="pending",page=1) => request<Page<AdminReview>>(`/admin/reviews?status=${encodeURIComponent(status)}&page=${page}&page_size=30`,{},token),
  moderateReview: (token:string,id:string,status:"published"|"rejected"|"pending",note="") => request<{id:string;status:string}>(`/admin/reviews/${id}`,{method:"PATCH",body:JSON.stringify({status,note})},token),
  loyaltyAccounts: (token:string,q="",page=1) => {const p=new URLSearchParams({page:String(page),page_size:"25"});if(q.trim())p.set("q",q.trim());return request<Page<LoyaltyAccountAdmin>>(`/admin/loyalty/accounts?${p}`,{},token);},
  grantBonus: (token:string,userId:string,payload:{amount:string;comment:string;idempotency_key:string}) => request<{user_id:string;balance:string;amount_added:string;duplicate?:boolean}>(`/admin/loyalty/accounts/${userId}/bonus`,{method:"POST",body:JSON.stringify(payload)},token),
  referrals: (token:string,q="",page=1) => {const p=new URLSearchParams({page:String(page),page_size:"50"});if(q.trim())p.set("q",q.trim());return request<Page<AdminReferral>>(`/admin/loyalty/referrals?${p}`,{},token);},
  cashbackRate: (token:string) => request<CashbackRate>("/admin/loyalty/cashback-rate",{},token),
  updateCashbackRate: (token:string,rate:string) => request<CashbackRate>("/admin/loyalty/cashback-rate",{method:"PUT",body:JSON.stringify({rate})},token),
  promoCodes: (token:string) => request<{items:PromoCodeAdmin[]}>("/admin/loyalty/promo-codes",{},token),
  createPromoCode: (token:string,payload:PromoCodeAdminPayload) => request<PromoCodeAdmin>("/admin/loyalty/promo-codes",{method:"POST",body:JSON.stringify(payload)},token),
  updatePromoCode: (token:string,id:string,payload:Partial<PromoCodeAdminPayload>) => request<PromoCodeAdmin>(`/admin/loyalty/promo-codes/${id}`,{method:"PATCH",body:JSON.stringify(payload)},token),
  deletePromoCode: (token:string,id:string) => request<{id:string;deleted:boolean}>(`/admin/loyalty/promo-codes/${id}`,{method:"DELETE"},token),
  deleteExpiredPromoCodes: (token:string) => request<{deleted:number;skipped_used:number}>("/admin/loyalty/promo-codes/delete-expired",{method:"POST"},token),
  warehouses: (token: string) => request<Warehouse[]>("/admin/warehouses", {}, token),
  stock: (token: string, warehouseId?: string) => { const p = new URLSearchParams(); if (warehouseId) p.set("warehouse_id", warehouseId); return request<StockBalance[]>(`/admin/stock${p.size ? `?${p}` : ""}`, {}, token); },
  adjustStock: (token: string, payload: StockAdjustmentPayload) => request<StockAdjustmentResult>("/admin/stock/adjust", { method: "POST", body: JSON.stringify(payload) }, token),
  stockMovements: (token: string, warehouseId?: string, productId?: string) => { const p = new URLSearchParams({ limit: "100" }); if (warehouseId) p.set("warehouse_id", warehouseId); if (productId) p.set("product_id", productId); return request<StockMovement[]>(`/admin/stock/movements?${p}`, {}, token); },
  categories: (token: string) => request<Category[]>("/admin/categories", {}, token),
  createCategory: (token: string, payload: CategoryPayload) => request<{id:string;name:string;slug:string}>("/admin/categories", { method: "POST", body: JSON.stringify(payload) }, token),
  updateCategory: (token: string, id: string, payload: Partial<CategoryPayload>) => request<{id:string;name:string;slug:string}>(`/admin/categories/${id}`, { method: "PATCH", body: JSON.stringify(payload) }, token),
  createProduct: (token: string, payload: ProductPayload) => request<{id:string;name:string}>("/admin/products", { method: "POST", body: JSON.stringify(payload) }, token),
  updateProduct: (token: string, id: string, payload: Partial<ProductPayload>) => request<{id:string;name:string}>(`/admin/products/${id}`, { method: "PATCH", body: JSON.stringify(payload) }, token),
  archiveProduct: (token: string, id: string) => request<{id:string;is_archived:boolean}>(`/admin/products/${id}/archive`, { method: "POST" }, token),
  deleteProduct: (token:string,id:string) => request<{id:string;deleted:boolean}>(`/admin/products/${id}`,{method:"DELETE"},token),
  restoreProduct: (token: string, id: string) => request<{id:string;is_archived:boolean;is_active:boolean}>(`/admin/products/${id}/restore`, { method: "POST" }, token),
  reorderProductImages: (token:string,productId:string,imageIds:string[]) => request<{image_ids:string[]}>(`/admin/products/${productId}/images/order`,{method:"PATCH",body:JSON.stringify({image_ids:imageIds})},token),
  deleteProductImage: (token:string,productId:string,imageId:string) => request<{id:string;deleted:boolean}>(`/admin/products/${productId}/images/${imageId}`,{method:"DELETE"},token),
  uploadProductImage: async (token: string, productId: string, file: File, sortOrder?: number) => {
    const form = new FormData();
    form.append("file", file);
    form.append("alt_text", file.name);
    form.append("sort_order", String(sortOrder ?? (file.type.startsWith("video/") ? 1 : 0)));
    const response = await fetch(`${API_BASE}/admin/products/${productId}/images`, {
      method: "POST", headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      body: form, credentials: "include", cache: "no-store",
    });
    if (!response.ok) {
      let message = `Не удалось загрузить изображение (${response.status})`;
      try { const body = await response.json(); if (typeof body.detail === "string") message = body.detail; } catch { /* non-JSON response */ }
      throw new ApiError(message, response.status);
    }
    return response.json() as Promise<{id:string;object_key:string}>;
  },
  products: (token: string, q = "", includeArchived = false, page = 1) => {
    const p = new URLSearchParams({ page: String(page), page_size: "50", include_archived: String(includeArchived) });
    if (q.trim()) p.set("q", q.trim());
    return request<Page<Product>>(`/admin/products?${p}`, {}, token);
  },
  canCancelOrders: (token: string) => request<{allowed:boolean}>("/admin/orders/can-cancel", {}, token),
  orders: (token: string, q = "", status = "", paymentStatus = "", page = 1) => {
    const p = new URLSearchParams({ page: String(page), page_size: "25" });
    if (q.trim()) p.set("q", q.trim()); if (status) p.set("status", status); if (paymentStatus) p.set("payment_status", paymentStatus);
    return request<Page<OrderRow>>(`/admin/orders?${p}`, {}, token);
  },
  order: (token: string, id: string) => request<OrderDetails>(`/admin/orders/${id}`, {}, token),
  prepareShipment: (token: string, id: string) => request<PreparedShipmentData>(`/admin/orders/${id}/shipments/prepare`, {}, token),
  createCarrierShipment: (token: string, orderId: string, provider: "cdek" | "ozon" | "5post", payload: Record<string, unknown>) => {
    const path = provider === "cdek" ? "cdek" : provider === "ozon" ? "ozon" : "5post";
    return request<Record<string, unknown>>(`/admin/orders/${orderId}/shipments/${path}`, { method: "POST", body: JSON.stringify(payload) }, token);
  },
  retryCarrierDispatch: (token: string, orderId: string) => request<{status:string;shipment_id:string;provider_shipment_id:string|null;tracking_number:string|null;error:string|null}>(`/admin/orders/${orderId}/shipments/dispatch-retry`, { method: "POST" }, token),
  createFivepostSupply: (token: string, shipmentIds: string[], shipmentDate: string) => request<{supply_id:string;number:string|null;status:string|null;provider_data?:Record<string,unknown>}>(`/admin/shipments/5post/supply`, { method: "POST", body: JSON.stringify({ shipment_ids: shipmentIds, shipment_date: shipmentDate }) }, token),
  refreshCarrierShipment: (token: string, shipmentId: string, provider: string) => {
    if (provider === "cdek") return request<Record<string, unknown>>(`/admin/shipments/${shipmentId}/cdek/refresh`, { method: "POST" }, token);
    if (provider === "ozon") return request<Record<string, unknown>>(`/admin/shipments/${shipmentId}/ozon/refresh`, { method: "POST", body: JSON.stringify({}) }, token);
    if (provider === "5post") return request<Record<string, unknown>>(`/admin/shipments/${shipmentId}/5post/refresh`, { method: "POST" }, token);
    throw new Error(`Неизвестный перевозчик: ${provider}`);
  },
  changeOrderStatus: (token: string, id: string, status: OrderStatus, comment?: string) => request<{id:string;status:OrderStatus;changed:boolean}>(`/admin/orders/${id}/status`, { method:"PATCH", body:JSON.stringify({status,...(comment ? {comment} : {})}) }, token),
  orderPayments: (token: string, id: string) => request<OrderPayment[]>(`/admin/orders/${id}/payments`, {}, token),
  orderReceipts: (token: string, id: string) => request<FiscalReceipt[]>(`/admin/orders/${id}/fiscal-receipts`, {}, token),
  refreshReceipt: (token: string, orderId: string, receiptId: string) => request<{receipt_id:string;status:string;receipt_url:string|null}>(`/admin/orders/${orderId}/fiscal-receipts/${receiptId}/refresh`, { method:"POST" }, token),
  customers: (token: string, q = "", page = 1) => { const p = new URLSearchParams({ page: String(page), page_size: "25" }); if (q.trim()) p.set("q", q.trim()); return request<Page<Customer>>(`/admin/customers?${p}`, {}, token); },
  customer: (token: string, id: string) => request<CustomerDetails>(`/admin/customers/${id}`, {}, token),
  updateCustomer: (token: string, id: string, payload: {first_name:string|null;last_name:string|null;phone:string|null;email:string|null;is_active:boolean}) => request<{id:string;phone:string|null;email:string|null;is_active:boolean}>(`/admin/customers/${id}`, {method:"PATCH", body:JSON.stringify(payload)}, token),
  deleteCustomer: (token: string, id: string) => request<{id:string;deleted:boolean;account_data_removed:boolean}>(`/admin/customers/${id}`, {method:"DELETE"}, token),
  financeSummary: (token: string, dateFrom: string, dateTo: string) => request<FinanceSummary>(`/admin/finance/summary?${new URLSearchParams({date_from:dateFrom,date_to:dateTo,currency:"RUB"})}`, {}, token),
  auditActors: (token:string) => request<AuditActor[]>("/admin/audit/actors",{},token),
  audit: (token:string, filters:AuditFilters={}) => { const p=new URLSearchParams(); Object.entries(filters).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!=="")p.set(k,String(v));}); return request<Page<AuditEntry>>(`/admin/audit?${p}`,{},token); },
  exportAudit: async (token:string, filters:AuditFilters={}) => { const p=new URLSearchParams(); Object.entries(filters).forEach(([k,v])=>{if(v!==undefined&&v!==null&&v!==""&&k!=="page"&&k!=="page_size")p.set(k,String(v));}); const response=await fetch(`${API_BASE}/admin/audit/export.xlsx?${p}`,{headers:{Authorization:`Bearer ${token}`},credentials:"include",cache:"no-store"}); if(!response.ok){let message=`Ошибка API (${response.status})`;try{const body=await response.json();if(typeof body.detail==="string")message=body.detail;}catch{} throw new ApiError(message,response.status);} return response.blob(); },
  refunds: (token:string,q="",status="") => { const p=new URLSearchParams(); if(q.trim())p.set("q",q.trim()); if(status)p.set("status",status); return request<{items:RefundRow[];page:number;page_size:number;total:number}>(`/admin/refunds?${p}`,{},token); },
  eligibleRefundPayments: (token:string) => request<RefundEligiblePayment[]>("/admin/refunds/eligible-payments",{},token),
  createRefund: (token:string,paymentId:string,payload:{amount:string;reason:string;items?:{order_item_id:string;quantity:number}[]}) => request<{refund_id:string|null;local_refund_id:string;status:string;amount:string;currency:string}>(`/payments/admin/${paymentId}/refunds`,{method:"POST",body:JSON.stringify(payload)},token),

  staff: (token: string) => request<StaffMember[]>("/admin/staff", {}, token),
  staffRoles: (token: string) => request<StaffRole[]>("/admin/staff/roles", {}, token),
  createStaff: (token: string, payload: StaffCreatePayload) => request<{staff_id:string;user_id:string;roles:string[]}>("/admin/staff", { method:"POST", body:JSON.stringify(payload) }, token),
  updateStaffRoles: (token: string, id: string, role_names: string[]) => request<{staff_id:string;roles:string[]}>(`/admin/staff/${id}/roles`, { method:"PUT", body:JSON.stringify({role_names}) }, token),
  updateStaffStatus: (token: string, id: string, is_active: boolean) => request<{staff_id:string;is_active:boolean}>(`/admin/staff/${id}/status`, { method:"PATCH", body:JSON.stringify({is_active}) }, token),
};
