import type {
  EyeRx,
  OrderFormErrors,
  OrderFormState,
  OrderPricingSummary,
  OrderStatus,
} from '../types/order';

export const ORDER_STATUS_OPTIONS: readonly OrderStatus[] = [
  'Pending Lab',
  'In Progress',
  'Ready for Pickup/Ship',
  'Delivered',
] as const;

export const BRAND_SUGGESTIONS: readonly string[] = [
  'Carrera',
  'GM',
  'Msct',
] as const;

export const LENS_TYPE_SUGGESTIONS: readonly string[] = [
  'Single Vision',
  'Progressive',
  'Bifocal',
  'Frame Only / Non-Rx',
] as const;

export const LENS_INDEX_SUGGESTIONS: readonly string[] = [
  '1.56 Standard',
  '1.61 Thin',
  '1.67 Super Thin',
  '1.74 Ultra Thin',
] as const;

export const COATING_SUGGESTIONS: readonly string[] = [
  'Anti-Reflective (AR)',
  'Blue Light Filter',
  'Photochromic / Transitions',
  'UV400',
  'Hydrophobic / Oleophobic',
  'Tint / Polarized',
] as const;

export const COURIER_SUGGESTIONS: readonly string[] = [
  'JNE',
  'J&T Express',
  'SiCepat',
  'AnterAja',
  'GoSend',
  'GrabExpress',
  'Paxel',
  'DHL',
  'FedEx',
  'Store Pickup',
] as const;

export const DELIVERY_METHOD_OPTIONS: readonly string[] = [
  'Regular',
  'Express / Next Day',
  'Same Day',
  'Instant',
  'Cargo',
  'Self Pickup',
] as const;

export function getTodayIsoDate(now: Date = new Date()): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function generateOrderId(
  now: Date = new Date(),
  randomSource: () => number = Math.random,
): string {
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  const suffix = String(Math.floor(randomSource() * 10000)).padStart(4, '0');
  return `ORD-${year}${month}${day}-${suffix}`;
}

export function formatDiopter(value: number): string {
  const rounded = Math.round(value * 4) / 4;
  if (Math.abs(rounded) < 0.001) {
    return '0.00';
  }
  const absFormatted = Math.abs(rounded).toFixed(2);
  return rounded > 0 ? `+${absFormatted}` : `-${absFormatted}`;
}

export function generateDiopterOptions(
  min: number,
  max: number,
  step: number = 0.25,
): string[] {
  const options: string[] = [];
  const totalSteps = Math.round((max - min) / step);
  for (let i = 0; i <= totalSteps; i += 1) {
    const val = min + i * step;
    options.push(formatDiopter(val));
  }
  return options;
}

export const SPH_OPTIONS = generateDiopterOptions(-20, 20, 0.25);
export const CYL_OPTIONS = generateDiopterOptions(-6, 6, 0.25);
export const ADD_OPTIONS = generateDiopterOptions(0.75, 3.5, 0.25);

export function isNonZeroDiopter(value: string): boolean {
  const num = Number.parseFloat(value);
  return Number.isFinite(num) && Math.abs(num) >= 0.01;
}

export function createEmptyEyeRx(): EyeRx {
  return {
    sph: '0.00',
    cyl: '0.00',
    axis: '',
    add: '',
  };
}

export function createInitialOrderForm(now: Date = new Date()): OrderFormState {
  return {
    orderId: generateOrderId(now),
    orderDate: getTodayIsoDate(now),
    orderVersion: 'v1',
    status: 'Pending Lab',
    customerName: '',
    dateOfBirth: '',
    phone: '',
    email: '',
    address: '',
    brand: '',
    frameSku: '',
    frameColorSize: '',
    od: createEmptyEyeRx(),
    os: createEmptyEyeRx(),
    pdMode: 'single',
    singlePd: '63',
    dualPdRight: '31.5',
    dualPdLeft: '31.5',
    lensType: '',
    lensIndex: '',
    coatings: '',
    recipientName: '',
    recipientPhone: '',
    recipientAddress: '',
    senderName: '',
    senderPhone: '',
    senderAddress: '',
    invoiceNumber: '',
    receiptNumber: '',
    courier: '',
    deliveryMethod: '',
    shippingDate: '',
    deliveryDate: '',
    salePrice: '',
    cogs: '',
    notes: '',
  };
}

export function parseCurrencyInput(raw: string): number {
  if (!raw.trim()) return 0;
  const parsed = Number.parseFloat(raw);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

export function calculatePricing(
  salePriceRaw: string,
  cogsRaw: string,
): OrderPricingSummary {
  const salePrice = Math.max(0, roundCurrency(parseCurrencyInput(salePriceRaw) || 0));
  const cogs = Math.max(0, roundCurrency(parseCurrencyInput(cogsRaw) || 0));
  const profitLoss = roundCurrency(salePrice - cogs);
  const marginPercent =
    salePrice > 0 ? Math.round((profitLoss / salePrice) * 1000) / 10 : null;

  return {
    salePrice,
    cogs,
    profitLoss,
    marginPercent,
  };
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100;
}

export function formatRupiah(amount: number): string {
  const abs = Math.abs(amount);
  const hasFraction = Math.abs(abs - Math.round(abs)) > 0.001;
  const formatted = new Intl.NumberFormat('id-ID', {
    minimumFractionDigits: hasFraction ? 2 : 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(abs);
  return amount < 0 ? `-Rp ${formatted}` : `Rp ${formatted}`;
}

export function resolveEffectiveBrand(form: Pick<OrderFormState, 'brand'>): string {
  return form.brand.trim();
}

export function validateAxisForEye(eye: EyeRx): string | undefined {
  if (!isNonZeroDiopter(eye.cyl)) {
    if (!eye.axis.trim()) return undefined;
  }
  const trimmed = eye.axis.trim();
  if (!trimmed) {
    return 'Axis (0–180) is required when CYL is non-zero.';
  }
  if (!/^\d+$/.test(trimmed)) {
    return 'Axis must be a whole number between 0 and 180.';
  }
  const axisNum = Number.parseInt(trimmed, 10);
  if (axisNum < 0 || axisNum > 180) {
    return 'Axis must be between 0 and 180.';
  }
  return undefined;
}

export function validateOrderForm(form: OrderFormState): OrderFormErrors {
  const errors: OrderFormErrors = {};

  if (!form.orderId.trim()) {
    errors.orderId = 'Order ID is required.';
  }

  if (!form.customerName.trim()) {
    errors.customerName = 'Client full name is required.';
  }

  const phoneDigits = form.phone.replace(/[^\d+]/g, '');
  if (!form.phone.trim()) {
    errors.phone = 'Phone or WhatsApp number is required.';
  } else if (phoneDigits.length < 7) {
    errors.phone = 'Enter a valid phone or WhatsApp number.';
  }

  if (form.email.trim()) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailPattern.test(form.email.trim())) {
      errors.email = 'Enter a valid email address.';
    }
  }

  if (!form.frameSku.trim()) {
    errors.frameSku = 'Frame model or SKU is required.';
  }

  const odAxisError = validateAxisForEye(form.od);
  if (odAxisError) {
    errors.odAxis = odAxisError;
  }

  const osAxisError = validateAxisForEye(form.os);
  if (osAxisError) {
    errors.osAxis = osAxisError;
  }

  if (form.pdMode === 'single') {
    const pd = Number.parseFloat(form.singlePd);
    if (!form.singlePd.trim() || !Number.isFinite(pd) || pd < 40 || pd > 85) {
      errors.singlePd = 'Enter Single PD between 40 and 85 mm.';
    }
  } else {
    const pdR = Number.parseFloat(form.dualPdRight);
    const pdL = Number.parseFloat(form.dualPdLeft);
    if (!form.dualPdRight.trim() || !Number.isFinite(pdR) || pdR < 20 || pdR > 45) {
      errors.dualPdRight = 'Right PD must be 20–45 mm.';
    }
    if (!form.dualPdLeft.trim() || !Number.isFinite(pdL) || pdL < 20 || pdL > 45) {
      errors.dualPdLeft = 'Left PD must be 20–45 mm.';
    }
  }

  const currencyChecks: Array<{
    key: 'salePrice' | 'cogs';
    label: string;
    value: string;
  }> = [
    { key: 'salePrice', label: 'Sale Price', value: form.salePrice },
    { key: 'cogs', label: 'Cost of Goods Purchased', value: form.cogs },
  ];

  for (const item of currencyChecks) {
    if (item.value.trim()) {
      const parsed = Number.parseFloat(item.value);
      if (!Number.isFinite(parsed) || parsed < 0) {
        errors[item.key] = `${item.label} cannot be negative.`;
      }
    }
  }

  return errors;
}

function formatEyeSpecLine(label: 'OD (Right)' | 'OS (Left)', eye: EyeRx): string {
  const sph = eye.sph || '0.00';
  const cyl = eye.cyl || '0.00';
  const axis = isNonZeroDiopter(cyl) || eye.axis.trim() ? `${eye.axis.trim() || '—'}°` : '—';
  const add = eye.add ? eye.add : 'None';
  return `${label.padEnd(11, ' ')} | SPH: ${sph.padStart(6, ' ')} | CYL: ${cyl.padStart(6, ' ')} | AXIS: ${axis.padStart(4, ' ')} | ADD: ${add}`;
}

export function buildLabSpecSheet(form: OrderFormState): string {
  const brand = resolveEffectiveBrand(form) || 'Unspecified';
  const pdText =
    form.pdMode === 'single'
      ? `${form.singlePd.trim() || '—'} mm (Single)`
      : `OD ${form.dualPdRight.trim() || '—'} mm / OS ${form.dualPdLeft.trim() || '—'} mm (Dual)`;

  const coatingsText = form.coatings.trim() ? form.coatings.trim() : 'None';

  const lines = [
    '=== OPTICAL LAB WORK ORDER ===',
    `Order ID   : ${form.orderId.trim()}${form.orderVersion.trim() ? ` (${form.orderVersion.trim()})` : ''}`,
    `Order Date : ${form.orderDate}`,
    `Frame      : ${brand} — ${form.frameSku.trim() || '—'}${form.frameColorSize.trim() ? ` (${form.frameColorSize.trim()})` : ''}`,
    '--- PRESCRIPTION (Rx) ---',
    formatEyeSpecLine('OD (Right)', form.od),
    formatEyeSpecLine('OS (Left)', form.os),
    `PD         : ${pdText}`,
    '--- LENS & TREATMENTS ---',
    `Lens Type  : ${form.lensType.trim() || 'Unspecified'}`,
    `Lens Index : ${form.lensIndex.trim() || 'Unspecified'}`,
    `Coatings   : ${coatingsText}`,
    '--- LAB / FITTING NOTES ---',
    form.notes.trim() ? form.notes.trim() : 'No special lab instructions.',
  ];

  return lines.join('\n');
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed === 'YOUR_WEB_APP_URL_HERE') return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
