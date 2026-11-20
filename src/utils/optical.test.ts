import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ADD_OPTIONS,
  CYL_OPTIONS,
  SPH_OPTIONS,
  buildLabSpecSheet,
  calculatePricing,
  createInitialOrderForm,
  formatDiopter,
  formatRupiah,
  generateOrderId,
  isValidAppsScriptUrl,
  validateOrderForm,
} from './optical';

test('generateOrderId follows ORD-YYYYMMDD-XXXX format', () => {
  const date = new Date(2026, 10, 14);
  const id = generateOrderId(date, () => 0.0427);
  assert.equal(id, 'ORD-20261114-0427');
  assert.match(id, /^ORD-\d{8}-\d{4}$/);
});

test('formatDiopter formats positive, negative, and zero values in 0.25 steps', () => {
  assert.equal(formatDiopter(0), '0.00');
  assert.equal(formatDiopter(-0.001), '0.00');
  assert.equal(formatDiopter(1.25), '+1.25');
  assert.equal(formatDiopter(-2.5), '-2.50');
  assert.equal(formatDiopter(20), '+20.00');
  assert.equal(formatDiopter(-20), '-20.00');
});

test('diopter option ranges match optical specifications', () => {
  assert.equal(SPH_OPTIONS[0], '-20.00');
  assert.equal(SPH_OPTIONS[SPH_OPTIONS.length - 1], '+20.00');
  assert.ok(SPH_OPTIONS.includes('0.00'));
  assert.equal(SPH_OPTIONS.length, 161);

  assert.equal(CYL_OPTIONS[0], '-6.00');
  assert.equal(CYL_OPTIONS[CYL_OPTIONS.length - 1], '+6.00');
  assert.equal(CYL_OPTIONS.length, 49);

  assert.equal(ADD_OPTIONS[0], '+0.75');
  assert.equal(ADD_OPTIONS[ADD_OPTIONS.length - 1], '+3.50');
  assert.equal(ADD_OPTIONS.length, 12);
});

test('validateOrderForm enforces required fields including editable orderId and AXIS when CYL is non-zero', () => {
  const form = createInitialOrderForm(new Date(2026, 10, 14));
  form.orderId = '';
  form.od.cyl = '-1.25';
  form.od.axis = '';

  const errors = validateOrderForm(form);
  assert.ok(errors.orderId);
  assert.ok(errors.customerName);
  assert.ok(errors.phone);
  assert.ok(errors.frameSku);
  assert.ok(errors.odAxis);
  assert.equal(errors.osAxis, undefined);

  form.orderId = 'ORD-CUSTOM-9001';
  form.customerName = 'Elena Vance';
  form.phone = '+1 555 234 9087';
  form.dateOfBirth = '1988-05-12';
  form.orderVersion = 'v2-Remake';
  form.brand = 'Lindberg';
  form.frameSku = 'LIN-9902';
  form.od.axis = '0';
  form.os.cyl = '+0.50';
  form.os.axis = '180';

  const validErrors = validateOrderForm(form);
  assert.deepEqual(validErrors, {});
});

test('validateOrderForm rejects out-of-range AXIS, invalid PD, and negative Rupiah values', () => {
  const form = createInitialOrderForm(new Date(2026, 10, 14));
  form.customerName = 'Marcus Chen';
  form.phone = '5551234567';
  form.frameSku = 'CAR-881';
  form.od.cyl = '-0.50';
  form.od.axis = '-1';
  form.os.cyl = '+0.50';
  form.os.axis = '185';
  form.pdMode = 'dual';
  form.dualPdRight = '15';
  form.dualPdLeft = '31.5';
  form.salePrice = '-50000';
  form.cogs = '-10000';

  const errors = validateOrderForm(form);
  assert.ok(errors.odAxis);
  assert.ok(errors.osAxis);
  assert.ok(errors.dualPdRight);
  assert.equal(errors.dualPdLeft, undefined);
  assert.ok(errors.salePrice);
  assert.ok(errors.cogs);
});

test('calculatePricing computes Sale Price - Cost of Goods Purchased and formats in Rupiah', () => {
  const summary = calculatePricing('1500000', '625000');
  assert.equal(summary.salePrice, 1500000);
  assert.equal(summary.cogs, 625000);
  assert.equal(summary.profitLoss, 875000);
  assert.equal(summary.marginPercent, 58.3);
  assert.equal(formatRupiah(summary.salePrice), 'Rp 1.500.000');
  assert.equal(formatRupiah(summary.profitLoss), 'Rp 875.000');

  const lossSummary = calculatePricing('400000', '650000');
  assert.equal(lossSummary.profitLoss, -250000);
  assert.equal(formatRupiah(lossSummary.profitLoss), '-Rp 250.000');
});

test('buildLabSpecSheet includes clinical Rx specs, fill-in brand/coatings, and excludes financial data', () => {
  const form = createInitialOrderForm(new Date(2026, 10, 14));
  form.orderId = 'ORD-20261114-4821';
  form.orderDate = '2026-11-14';
  form.orderVersion = 'v2';
  form.customerName = 'Secret Financial Test Customer';
  form.dateOfBirth = '1990-01-20';
  form.invoiceNumber = 'INV-2026-0091';
  form.receiptNumber = 'RCP-88991122';
  form.courier = 'JNE';
  form.deliveryMethod = 'Express / Next Day';
  form.shippingDate = '2026-11-15';
  form.deliveryDate = '2026-11-17';
  form.brand = 'Carrera';
  form.frameSku = 'CA-8864-V';
  form.frameColorSize = 'Matte Black / 54-17-145';
  form.od = { sph: '-2.25', cyl: '-0.75', axis: '175', add: '+1.50' };
  form.os = { sph: '-2.00', cyl: '-0.50', axis: '5', add: '+1.50' };
  form.pdMode = 'dual';
  form.dualPdRight = '32.0';
  form.dualPdLeft = '31.5';
  form.lensType = 'Progressive';
  form.lensIndex = '1.67 Super Thin';
  form.coatings = 'Anti-Reflective (AR), Blue Light Filter';
  form.salePrice = '2450000';
  form.cogs = '985000';
  form.notes = 'Edge polish required; verify fitting cross height.';

  const spec = buildLabSpecSheet(form);
  assert.match(spec, /ORD-20261114-4821 \(v2\)/);
  assert.match(spec, /CA-8864-V/);
  assert.match(spec, /-2\.25/);
  assert.match(spec, /175°/);
  assert.match(spec, /\+1\.50/);
  assert.match(spec, /OD 32\.0 mm \/ OS 31\.5 mm/);
  assert.match(spec, /Progressive/);
  assert.match(spec, /1\.67 Super Thin/);
  assert.match(spec, /Anti-Reflective \(AR\), Blue Light Filter/);
  assert.match(spec, /Edge polish required/);

  // Must strictly exclude financial figures & invoice/DOB details
  assert.doesNotMatch(spec, /2450000/);
  assert.doesNotMatch(spec, /985000/);
  assert.doesNotMatch(spec, /INV-2026/);
  assert.doesNotMatch(spec, /RCP-8899/);
  assert.doesNotMatch(spec, /1990-01-20/);
  assert.doesNotMatch(spec, /Price|COGS|Profit|Loss|Rp/i);

  // Supports arbitrary free-text Lens Type & Lens Index as well as Unspecified fallback
  form.lensType = '  Bespoke Digital Progressive  ';
  form.lensIndex = '1.74 Double Aspheric';
  const customLensSpec = buildLabSpecSheet(form);
  assert.match(customLensSpec, /Lens Type  : Bespoke Digital Progressive/);
  assert.match(customLensSpec, /Lens Index : 1\.74 Double Aspheric/);

  form.lensType = '';
  form.lensIndex = '   ';
  const emptyLensSpec = buildLabSpecSheet(form);
  assert.match(emptyLensSpec, /Lens Type  : Unspecified/);
  assert.match(emptyLensSpec, /Lens Index : Unspecified/);
});

test('isValidAppsScriptUrl detects placeholder vs valid URLs', () => {
  assert.equal(isValidAppsScriptUrl('YOUR_WEB_APP_URL_HERE'), false);
  assert.equal(isValidAppsScriptUrl(''), false);
  assert.equal(
    isValidAppsScriptUrl('https://script.google.com/macros/s/AKfycbx123/exec'),
    true,
  );
});
