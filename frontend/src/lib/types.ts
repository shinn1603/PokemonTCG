export type RoleName = "CUSTOMER" | "STAFF_WAREHOUSE" | "STAFF_CSKH" | "ADMIN";
export type ProductType = "SINGLE" | "SEALED" | "GRADED" | "ACCESSORY";

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  errors?: Record<string, string>;
  timestamp: string;
}

export interface PageResponse<T> {
  items: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  hasNext: boolean;
}

export interface UserProfile {
  id: number;
  email: string;
  fullName: string;
  phone?: string;
  avatarUrl?: string;
  role: RoleName;
  pointBalance: number;
  emailVerified?: boolean;
  oauthProvider?: string;
  createdAt: string;
}

export interface AuthConfig {
  googleClientId: string;
  googleConfigured: boolean;
  mailEnabled: boolean;
  otpExpiryMinutes: number;
  otpResendCooldownSeconds: number;
}

export interface OtpSendResult {
  email: string;
  purpose: string;
  referenceCode?: string;
  expiresInSeconds: number;
  cooldownSeconds: number;
  mailEnabled: boolean;
  devOtpCode?: string | null;
}

export interface EmailLogItem {
  id: number;
  recipientEmail: string;
  subject: string;
  mailType: string;
  referenceCode?: string;
  plainSummary?: string;
  htmlContent: string;
  deliveryStatus: string;
  errorMessage?: string;
  createdAt: string;
}

export interface HeroProductItem {
  id: number;
  slug: string;
  name: string;
  setLabel: string;
  imageUrl?: string;
}

export interface ShippingZone {
  id: number;
  provinceName: string;
  metro: boolean;
  standardFee: number;
  standardEta: string;
  expressEnabled: boolean;
  expressFee: number;
  expressEta?: string;
  carriers: string[];
  sortOrder: number;
  active: boolean;
}

export interface StorePolicy {
  id: number;
  slug: string;
  title: string;
  content: string;
  sortOrder: number;
  active: boolean;
  updatedAt: string;
}

export interface SupportFaq {
  id: number;
  question: string;
  keywords: string;
  answer: string;
  relatedProductType?: string;
  showAsQuickPrompt: boolean;
  sortOrder: number;
  active: boolean;
}

export interface StoreSettingItem {
  key: string;
  value: string;
  valueType: string;
  groupName: string;
  label: string;
  updatedAt: string;
}

export interface StorefrontConfig {
  storeName: string;
  brandShort: string;
  hotline: string;
  contactEmail: string;
  storeAddress: string;
  storeCity: string;
  heroTitle: string;
  heroSubtitle: string;
  heroProducts: HeroProductItem[];
  codMaxAmount: number;
  reservationMinutes: number;
  returnWindowDays: number;
  maxPointDiscountPercent: number;
  pointEarnRate: number;
  reviewBasePoints: number;
  reviewImageBonusPoints: number;
  reviewVideoBonusPoints: number;
  weeklyCheckinRewards: number[];
  packingNotes: Record<string, string>;
  shippingZones: ShippingZone[];
  carriers: string[];
  policies: StorePolicy[];
}

export interface Address {
  id: number;
  receiverName: string;
  phone: string;
  province: string;
  district: string;
  ward: string;
  streetAddress: string;
  fullAddress: string;
  isDefault: boolean;
}

export interface TcgSet {
  id: number;
  code: string;
  name: string;
  series: string;
  releaseDate?: string;
  totalCards?: number;
  logoUrl?: string;
  symbolUrl?: string;
}

export interface CardMetadata {
  cardNumber?: string;
  rarity?: string;
  supertype?: string;
  subtypes?: string;
  pokemonType?: string;
  hp?: number;
  artist?: string;
  regulationMark?: string;
  externalApiId?: string;
}

export interface ProductVariant {
  id: number;
  sku: string;
  language: string;
  finish: string;
  cardCondition: string;
  gradingCompany?: string;
  gradeScore?: string;
  certNumber?: string;
  certVerifyUrl?: string;
  price: number;
  originalPrice?: number;
  availableStock: number;
  reservedStock: number;
  active: boolean;
  summaryLabel: string;
  flashSalePrice?: number;
  flashSaleEndTime?: string;
  flashSaleRemainingQuota?: number;
  flashSaleMaxPerUser?: number;
}

export interface ProductSummary {
  id: number;
  slug: string;
  name: string;
  productType: ProductType;
  set?: TcgSet;
  baseImageUrl?: string;
  featured: boolean;
  preorder: boolean;
  expectedReleaseDate?: string;
  soldCount: number;
  ratingAvg: number;
  reviewCount: number;
  minPrice: number;
  maxPrice: number;
  totalAvailableStock: number;
  cardMetadata?: CardMetadata;
  variants: ProductVariant[];
}

export interface ProductDetail extends ProductSummary {
  shortDescription?: string;
  description?: string;
  active: boolean;
  packCount?: number;
  images: { id: number; variantId?: number; url: string; imageType: string; sortOrder: number }[];
}

export interface AutocompleteItem {
  id: number;
  slug: string;
  name: string;
  productType: ProductType;
  setName?: string;
  cardNumber?: string;
  rarity?: string;
  imageUrl?: string;
  minPrice: number;
}

export interface CartItem {
  id: number;
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  productImage?: string;
  sku: string;
  variantSummary: string;
  preorder: boolean;
  expectedReleaseDate?: string;
  quantity: number;
  availableStock: number;
  maxAllowedQty?: number;
  flashSaleMaxPerUser?: number;
  regularPrice: number;
  effectivePrice: number;
  flashSaleActive: boolean;
  flashSaleItemId?: number;
  lineTotal: number;
  stockWarning: boolean;
}

export interface CartData {
  items: CartItem[];
  totalQuantity: number;
  subtotal: number;
  hasPreorderItems: boolean;
  hasMixedPreorderAndInStock: boolean;
  preorderNotice?: string;
}

export interface Voucher {
  id: number;
  code: string;
  title: string;
  description?: string;
  voucherType: "FIXED_AMOUNT" | "PERCENTAGE" | "FREE_SHIPPING";
  scopeType: string;
  scopeValue?: string;
  discountValue: number;
  maxDiscountAmount?: number;
  minOrderAmount: number;
  usageLimit: number;
  usedCount: number;
  perUserLimit: number;
  startDate: string;
  endDate: string;
  active: boolean;
  usableNow: boolean;
  savedByUser: boolean;
}

export interface FlashSaleItem {
  id: number;
  variantId: number;
  productId: number;
  productSlug: string;
  productName: string;
  productImage?: string;
  variantSummary: string;
  originalPrice: number;
  salePrice: number;
  discountPercent: number;
  totalQuota: number;
  soldCount: number;
  remainingQuota: number;
  maxPerUser: number;
  availableStock: number;
}

export interface FlashSale {
  id: number;
  name: string;
  description?: string;
  startTime: string;
  endTime: string;
  active?: boolean;
  status: string;
  items: FlashSaleItem[];
}

export interface CheckoutPreview {
  items: {
    variantId: number;
    productId: number;
    productName: string;
    productSlug: string;
    productImage?: string;
    sku: string;
    variantSummary: string;
    preorder: boolean;
    expectedReleaseDate?: string;
    quantity: number;
    availableStock: number;
    regularPrice: number;
    unitPrice: number;
    flashSaleApplied: boolean;
    lineTotal: number;
  }[];
  availableShippingOptions: { method: string; label: string; eta: string; fee: number; carriers: string[] }[];
  selectedShippingMethod: string;
  subtotal: number;
  appliedVoucherCode?: string;
  voucherDiscount: number;
  appliedShippingVoucherCode?: string;
  shippingFee: number;
  shippingDiscount: number;
  maxUsablePoints: number;
  pointsApplied: number;
  pointDiscount: number;
  grandTotal: number;
  codAllowed: boolean;
  codDisabledReason?: string;
  preorderOrder: boolean;
  mixedPreorderWarning: boolean;
  expectedShipDate?: string;
  userPointBalance: number;
}

export interface OrderRecord {
  id: number;
  orderCode: string;
  userId: number;
  customerEmail: string;
  status: string;
  paymentMethod: string;
  paymentStatus: string;
  shippingMethod: string;
  shippingCarrier?: string;
  trackingCode?: string;
  receiverName: string;
  receiverPhone: string;
  shippingProvince: string;
  shippingAddressFull: string;
  customerNote?: string;
  subtotal: number;
  voucherCode?: string;
  voucherDiscount: number;
  shippingVoucherCode?: string;
  shippingFee: number;
  shippingDiscount: number;
  pointsUsed: number;
  pointDiscount: number;
  grandTotal: number;
  preorder: boolean;
  expectedShipDate?: string;
  packingChecklist?: {
    sleeveProtected: boolean;
    toploaderProtected: boolean;
    cardboardSandwiched: boolean;
    bubbleWrapped: boolean;
    tamperSealApplied: boolean;
    packingProofUrl?: string;
    note?: string;
  };
  packingProofUrl?: string;
  cancelReason?: string;
  paymentExpiresAt?: string;
  createdAt: string;
  deliveredAt?: string;
  items: {
    id: number;
    productId: number;
    variantId: number;
    productName: string;
    productSlug: string;
    productImage?: string;
    variantSummary: string;
    sku: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }[];
  histories: { fromStatus?: string; toStatus: string; note?: string; changedBy?: string; createdAt: string }[];
  paymentInfo?: {
    provider: string;
    status: string;
    amount: number;
    bankId: string;
    accountNo: string;
    accountName: string;
    transferContent: string;
    qrUrl?: string;
    expiresAt?: string;
    paidAt?: string;
  };
}

export interface LoyaltyDashboard {
  balance: number;
  totalEarned: number;
  totalSpent: number;
  totalCheckins: number;
  currentStreak: number;
  checkedInToday: boolean;
  weeklySchedule: { day: number; reward: number; completed: boolean }[];
  recentTransactions: {
    id: number;
    txType: string;
    amount: number;
    balanceAfter: number;
    note?: string;
    createdAt: string;
  }[];
}

export interface BlogPostSummary {
  id: number;
  slug: string;
  title: string;
  excerpt?: string;
  featuredImageUrl?: string;
  category?: { id: number; slug: string; name: string };
  authorName: string;
  tags: string[];
  viewCount: number;
  publishedAt?: string;
}

export interface BlogPostDetail extends BlogPostSummary {
  content: string;
  metaTitle?: string;
  metaDescription?: string;
  relatedProducts: ProductSummary[];
  comments: { id: number; userName: string; content: string; status: string; createdAt: string }[];
}
