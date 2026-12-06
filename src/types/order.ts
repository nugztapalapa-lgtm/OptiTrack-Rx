export type OrderStatus =
  | 'Pending Lab'
  | 'In Progress'
  | 'Ready for Pickup/Ship'
  | 'Delivered';

export type PdMode = 'single' | 'dual';

export interface EyeRx {
  sph: string;
  cyl: string;
  axis: string;
  add: string;
}

export interface OrderFormState {
  orderId: string;
  orderDate: string;
  orderVersion: string;
  status: OrderStatus;
  customerName: string;
  dateOfBirth: string;
  phone: string;
  email: string;
  address: string;
  brand: string;
  frameSku: string;
  frameColorSize: string;
  od: EyeRx;
  os: EyeRx;
  pdMode: PdMode;
  singlePd: string;
  dualPdRight: string;
  dualPdLeft: string;
  lensType: string;
  lensIndex: string;
  coatings: string;
  recipientName: string;
  recipientPhone: string;
  recipientAddress: string;
  senderName: string;
  senderPhone: string;
  senderAddress: string;
  invoiceNumber: string;
  receiptNumber: string;
  courier: string;
  deliveryMethod: string;
  shippingDate: string;
  deliveryDate: string;
  salePrice: string;
  cogs: string;
  notes: string;
}

export interface OrderPricingSummary {
  salePrice: number;
  cogs: number;
  profitLoss: number;
  marginPercent: number | null;
}

export type OrderFormErrors = Partial<Record<
  | 'orderId'
  | 'customerName'
  | 'phone'
  | 'email'
  | 'frameSku'
  | 'odAxis'
  | 'osAxis'
  | 'singlePd'
  | 'dualPdRight'
  | 'dualPdLeft'
  | 'salePrice'
  | 'cogs',
  string
>>;

export type UserRole = 'admin' | 'staff';

export type AccountStatus = 'Pending' | 'Active' | 'Disabled' | 'Rejected';

export interface AuthSession {
  token: string;
  username: string;
  role: UserRole;
  expiresAt: string;
  mode: 'apps-script' | 'preview';
}

export interface StaffAccount {
  registeredAt: string;
  fullName: string;
  username: string;
  email: string;
  role: UserRole;
  status: AccountStatus;
  reviewedBy: string;
  reviewedAt: string;
}

export interface RegistrationFormInput {
  fullName: string;
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}

export type RegistrationFormErrors = Partial<
  Record<keyof RegistrationFormInput, string>
>;

export interface SubmittedOrderRecord {
  order: OrderFormState;
  pricing: OrderPricingSummary;
  labSpecText: string;
  submittedAt: string;
  rowNumber?: number;
  mode: 'apps-script' | 'preview';
}
