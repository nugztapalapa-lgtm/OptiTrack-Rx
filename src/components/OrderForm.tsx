import { useMemo, type FormEvent } from 'react';
import {
  AlertCircle,
  ArrowRightLeft,
  CheckCircle2,
  Copy,
  Loader2,
  RefreshCw,
  RotateCcw,
} from 'lucide-react';
import type {
  EyeRx,
  OrderFormErrors,
  OrderFormState,
  OrderStatus,
} from '../types/order';
import {
  ADD_OPTIONS,
  BRAND_SUGGESTIONS,
  COATING_SUGGESTIONS,
  COURIER_SUGGESTIONS,
  CYL_OPTIONS,
  DELIVERY_METHOD_OPTIONS,
  LENS_INDEX_SUGGESTIONS,
  LENS_TYPE_SUGGESTIONS,
  ORDER_STATUS_OPTIONS,
  SPH_OPTIONS,
  calculatePricing,
  formatRupiah,
  isNonZeroDiopter,
  resolveEffectiveBrand,
} from '../utils/optical';

interface OrderFormProps {
  form: OrderFormState;
  errors: OrderFormErrors;
  isSubmitting: boolean;
  submitError: string | null;
  onChange: (updater: (prev: OrderFormState) => OrderFormState) => void;
  onClearError: (field: keyof OrderFormErrors) => void;
  onRegenerateOrderId: () => void;
  onResetForm: () => void;
  onSubmit: (e: FormEvent) => void;
}

const inputBaseClass =
  'w-full h-11 px-3.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

const inputErrorClass =
  'w-full h-11 px-3.5 rounded-lg border border-red-400 bg-red-50/30 text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-red-600 focus:ring-2 focus:ring-red-600/20';

const selectMonoClass =
  'w-full h-11 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-slate-900 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20';

export function OrderForm({
  form,
  errors,
  isSubmitting,
  submitError,
  onChange,
  onClearError,
  onRegenerateOrderId,
  onResetForm,
  onSubmit,
}: OrderFormProps) {
  const pricing = useMemo(
    () => calculatePricing(form.salePrice, form.cogs),
    [form.salePrice, form.cogs],
  );

  function updateEye(eyeKey: 'od' | 'os', field: keyof EyeRx, value: string) {
    onChange((prev) => ({
      ...prev,
      [eyeKey]: {
        ...prev[eyeKey],
        [field]: value,
      },
    }));
    if (eyeKey === 'od' && (field === 'axis' || field === 'cyl')) {
      onClearError('odAxis');
    }
    if (eyeKey === 'os' && (field === 'axis' || field === 'cyl')) {
      onClearError('osAxis');
    }
  }

  function handleCopyOdToOs() {
    onChange((prev) => ({
      ...prev,
      os: { ...prev.od },
    }));
    onClearError('osAxis');
  }

  function handleCopyClientToRecipient() {
    onChange((prev) => ({
      ...prev,
      recipientName: prev.customerName,
      recipientPhone: prev.phone,
      recipientAddress: prev.address,
    }));
  }

  const effectiveBrand = resolveEffectiveBrand(form);
  const errorCount = Object.keys(errors).length;

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      {/* Editable Order ID, Order Date & Order Version Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1 max-w-2xl">
          <div>
            <label
              htmlFor="order-id-input"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Order ID <span className="text-red-600">*</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                id="order-id-input"
                data-testid="order-id-input"
                type="text"
                required
                value={form.orderId}
                onChange={(e) => {
                  onChange((prev) => ({ ...prev, orderId: e.target.value }));
                  onClearError('orderId');
                }}
                placeholder="ORD-YYYYMMDD-XXXX"
                aria-invalid={Boolean(errors.orderId)}
                className={`w-full h-9 px-3 rounded-lg border font-mono tabular-nums text-xs font-semibold text-slate-900 placeholder:text-slate-400 focus:outline-none ${
                  errors.orderId
                    ? 'border-red-400 bg-red-50/30 focus:border-red-600 focus:ring-2 focus:ring-red-600/20'
                    : 'border-slate-300 bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20'
                }`}
              />
              <button
                type="button"
                onClick={() => {
                  onRegenerateOrderId();
                  onClearError('orderId');
                }}
                title="Generate new Order ID"
                aria-label="Generate new Order ID"
                className="w-9 h-9 shrink-0 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
            {errors.orderId && (
              <p className="mt-1 text-xs text-red-600 font-medium">
                {errors.orderId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="order-date"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Order Date
            </label>
            <input
              id="order-date"
              type="date"
              value={form.orderDate}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, orderDate: e.target.value }))
              }
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono tabular-nums text-xs font-medium text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>

          <div>
            <label
              htmlFor="order-version"
              className="block text-xs font-medium text-slate-600 mb-1"
            >
              Order Version
            </label>
            <input
              id="order-version"
              type="text"
              value={form.orderVersion}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, orderVersion: e.target.value }))
              }
              placeholder="e.g. v1, Remake"
              className="w-full h-9 px-3 rounded-lg border border-slate-300 bg-white font-mono text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
            />
          </div>
        </div>

        <button
          type="button"
          onClick={onResetForm}
          className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
        >
          <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
          Reset Form
        </button>
      </div>

      {submitError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900"
        >
          <AlertCircle
            className="w-5 h-5 text-red-600 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">Unable to submit order</p>
            <p className="text-red-800 mt-0.5">{submitError}</p>
          </div>
        </div>
      )}

      {errorCount > 0 && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-950"
        >
          <AlertCircle
            className="w-5 h-5 text-amber-700 shrink-0 mt-0.5"
            aria-hidden="true"
          />
          <div>
            <p className="font-semibold">
              Please review {errorCount} required{' '}
              {errorCount === 1 ? 'field' : 'fields'} highlighted below before
              submitting.
            </p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Form Sections A-F */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section A: Client & Order Info */}
          <section
            aria-labelledby="section-a-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
              <h2
                id="section-a-title"
                className="text-base font-semibold text-slate-900"
              >
                Section A. Client &amp; Order Info
              </h2>
              <span className="text-xs text-slate-500">Required fields marked *</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="order-status"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Order Status
                </label>
                <select
                  id="order-status"
                  value={form.status}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      status: e.target.value as OrderStatus,
                    }))
                  }
                  className={inputBaseClass}
                >
                  {ORDER_STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="customer-name"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Client Full Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="customer-name"
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => {
                    onChange((prev) => ({ ...prev, customerName: e.target.value }));
                    onClearError('customerName');
                  }}
                  placeholder="e.g. Elena Vance"
                  aria-invalid={Boolean(errors.customerName)}
                  className={errors.customerName ? inputErrorClass : inputBaseClass}
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.customerName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="date-of-birth"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Date of Birth{' '}
                  <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="date-of-birth"
                  type="date"
                  value={form.dateOfBirth}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, dateOfBirth: e.target.value }))
                  }
                  className={`${inputBaseClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="customer-phone"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Phone / WhatsApp Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="customer-phone"
                  type="tel"
                  required
                  value={form.phone}
                  onChange={(e) => {
                    onChange((prev) => ({ ...prev, phone: e.target.value }));
                    onClearError('phone');
                  }}
                  placeholder="e.g. +1 555 234 9087"
                  aria-invalid={Boolean(errors.phone)}
                  className={errors.phone ? inputErrorClass : inputBaseClass}
                />
                {errors.phone && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.phone}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="customer-email"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Email Address <span className="text-xs font-normal text-slate-400">(optional)</span>
                </label>
                <input
                  id="customer-email"
                  type="email"
                  value={form.email}
                  onChange={(e) => {
                    onChange((prev) => ({ ...prev, email: e.target.value }));
                    onClearError('email');
                  }}
                  placeholder="patient@example.com"
                  aria-invalid={Boolean(errors.email)}
                  className={errors.email ? inputErrorClass : inputBaseClass}
                />
                {errors.email && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.email}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="customer-address"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Client Address
                </label>
                <textarea
                  id="customer-address"
                  rows={2}
                  value={form.address}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, address: e.target.value }))
                  }
                  placeholder="Street address, apartment/suite, city, postal code"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                />
              </div>
            </div>
          </section>

          {/* Section B: Frame Details */}
          <section
            aria-labelledby="section-b-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200">
              <h2
                id="section-b-title"
                className="text-base font-semibold text-slate-900"
              >
                Section B. Frame Details
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="frame-brand"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Brand
                </label>
                <input
                  id="frame-brand"
                  type="text"
                  list="brand-suggestions"
                  value={form.brand}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, brand: e.target.value }))
                  }
                  placeholder="e.g. Carrera, GM, Msct, Lindberg"
                  className={inputBaseClass}
                />
                <datalist id="brand-suggestions">
                  {BRAND_SUGGESTIONS.map((brand) => (
                    <option key={brand} value={brand} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="frame-sku"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Frame Model / SKU <span className="text-red-600">*</span>
                </label>
                <input
                  id="frame-sku"
                  type="text"
                  required
                  value={form.frameSku}
                  onChange={(e) => {
                    onChange((prev) => ({ ...prev, frameSku: e.target.value }));
                    onClearError('frameSku');
                  }}
                  placeholder="e.g. CA-8864-V"
                  aria-invalid={Boolean(errors.frameSku)}
                  className={`${
                    errors.frameSku ? inputErrorClass : inputBaseClass
                  } font-mono`}
                />
                {errors.frameSku && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.frameSku}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="frame-color-size"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Frame Color &amp; Size
                </label>
                <input
                  id="frame-color-size"
                  type="text"
                  value={form.frameColorSize}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      frameColorSize: e.target.value,
                    }))
                  }
                  placeholder="e.g. Black / 52-18-140"
                  className={inputBaseClass}
                />
              </div>
            </div>
          </section>

          {/* Section C: Prescription Specifications (OD & OS) */}
          <section
            aria-labelledby="section-c-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2
                  id="section-c-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Section C. Prescription Specifications (OD &amp; OS)
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  0.25 diopter steps · AXIS (0–180) required whenever CYL is non-zero
                </p>
              </div>
              <button
                type="button"
                onClick={handleCopyOdToOs}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-teal-200 bg-teal-50 text-xs font-semibold text-teal-800 hover:bg-teal-100 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
              >
                <ArrowRightLeft className="w-3.5 h-3.5" aria-hidden="true" />
                Copy Right (OD) to Left (OS)
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Right Eye (OD) */}
              <div className="space-y-3.5 md:pr-3 md:border-r md:border-slate-200">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Right Eye (OD)
                  </h3>
                  <span className="font-mono text-xs text-slate-500">OD</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="od-sph"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      SPH (Sphere)
                    </label>
                    <select
                      id="od-sph"
                      value={form.od.sph}
                      onChange={(e) => updateEye('od', 'sph', e.target.value)}
                      className={selectMonoClass}
                    >
                      {SPH_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="od-cyl"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      CYL (Cylinder)
                    </label>
                    <select
                      id="od-cyl"
                      value={form.od.cyl}
                      onChange={(e) => updateEye('od', 'cyl', e.target.value)}
                      className={selectMonoClass}
                    >
                      {CYL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="od-axis"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      AXIS (0–180)
                      {isNonZeroDiopter(form.od.cyl) && (
                        <span className="text-red-600 ml-0.5">*</span>
                      )}
                    </label>
                    <input
                      id="od-axis"
                      type="number"
                      min={0}
                      max={180}
                      step={1}
                      inputMode="numeric"
                      value={form.od.axis}
                      onChange={(e) => updateEye('od', 'axis', e.target.value)}
                      placeholder={isNonZeroDiopter(form.od.cyl) ? 'Required' : '—'}
                      aria-invalid={Boolean(errors.odAxis)}
                      className={`${
                        errors.odAxis ? inputErrorClass : inputBaseClass
                      } font-mono tabular-nums`}
                    />
                    {errors.odAxis && (
                      <p className="mt-1 text-xs text-red-600 font-medium">
                        {errors.odAxis}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="od-add"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      ADD (Reading)
                    </label>
                    <select
                      id="od-add"
                      value={form.od.add}
                      onChange={(e) => updateEye('od', 'add', e.target.value)}
                      className={selectMonoClass}
                    >
                      <option value="">None</option>
                      {ADD_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Left Eye (OS) */}
              <div className="space-y-3.5 md:pl-1">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Left Eye (OS)
                  </h3>
                  <span className="font-mono text-xs text-slate-500">OS</span>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="os-sph"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      SPH (Sphere)
                    </label>
                    <select
                      id="os-sph"
                      value={form.os.sph}
                      onChange={(e) => updateEye('os', 'sph', e.target.value)}
                      className={selectMonoClass}
                    >
                      {SPH_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="os-cyl"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      CYL (Cylinder)
                    </label>
                    <select
                      id="os-cyl"
                      value={form.os.cyl}
                      onChange={(e) => updateEye('os', 'cyl', e.target.value)}
                      className={selectMonoClass}
                    >
                      {CYL_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="os-axis"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      AXIS (0–180)
                      {isNonZeroDiopter(form.os.cyl) && (
                        <span className="text-red-600 ml-0.5">*</span>
                      )}
                    </label>
                    <input
                      id="os-axis"
                      type="number"
                      min={0}
                      max={180}
                      step={1}
                      inputMode="numeric"
                      value={form.os.axis}
                      onChange={(e) => updateEye('os', 'axis', e.target.value)}
                      placeholder={isNonZeroDiopter(form.os.cyl) ? 'Required' : '—'}
                      aria-invalid={Boolean(errors.osAxis)}
                      className={`${
                        errors.osAxis ? inputErrorClass : inputBaseClass
                      } font-mono tabular-nums`}
                    />
                    {errors.osAxis && (
                      <p className="mt-1 text-xs text-red-600 font-medium">
                        {errors.osAxis}
                      </p>
                    )}
                  </div>

                  <div>
                    <label
                      htmlFor="os-add"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      ADD (Reading)
                    </label>
                    <select
                      id="os-add"
                      value={form.os.add}
                      onChange={(e) => updateEye('os', 'add', e.target.value)}
                      className={selectMonoClass}
                    >
                      <option value="">None</option>
                      {ADD_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {opt}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Pupillary Distance (PD) */}
            <div className="mt-6 pt-5 border-t border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <span className="text-sm font-medium text-slate-800">
                  Pupillary Distance (PD)
                </span>
                <div
                  role="tablist"
                  aria-label="Pupillary distance mode"
                  className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={form.pdMode === 'single'}
                    onClick={() => {
                      onChange((prev) => ({ ...prev, pdMode: 'single' }));
                      onClearError('dualPdRight');
                      onClearError('dualPdLeft');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      form.pdMode === 'single'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Single PD
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={form.pdMode === 'dual'}
                    onClick={() => {
                      onChange((prev) => ({ ...prev, pdMode: 'dual' }));
                      onClearError('singlePd');
                    }}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      form.pdMode === 'dual'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Dual PD (R / L)
                  </button>
                </div>
              </div>

              {form.pdMode === 'single' ? (
                <div className="max-w-xs">
                  <label
                    htmlFor="single-pd"
                    className="block text-xs font-medium text-slate-600 mb-1"
                  >
                    Binocular PD (mm)
                  </label>
                  <input
                    id="single-pd"
                    type="number"
                    min={40}
                    max={85}
                    step={0.5}
                    inputMode="decimal"
                    value={form.singlePd}
                    onChange={(e) => {
                      onChange((prev) => ({ ...prev, singlePd: e.target.value }));
                      onClearError('singlePd');
                    }}
                    placeholder="63"
                    aria-invalid={Boolean(errors.singlePd)}
                    className={`${
                      errors.singlePd ? inputErrorClass : inputBaseClass
                    } font-mono tabular-nums`}
                  />
                  {errors.singlePd && (
                    <p className="mt-1 text-xs text-red-600 font-medium">
                      {errors.singlePd}
                    </p>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-md">
                  <div>
                    <label
                      htmlFor="dual-pd-right"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Right PD (OD) mm
                    </label>
                    <input
                      id="dual-pd-right"
                      type="number"
                      min={20}
                      max={45}
                      step={0.5}
                      inputMode="decimal"
                      value={form.dualPdRight}
                      onChange={(e) => {
                        onChange((prev) => ({
                          ...prev,
                          dualPdRight: e.target.value,
                        }));
                        onClearError('dualPdRight');
                      }}
                      placeholder="31.5"
                      aria-invalid={Boolean(errors.dualPdRight)}
                      className={`${
                        errors.dualPdRight ? inputErrorClass : inputBaseClass
                      } font-mono tabular-nums`}
                    />
                    {errors.dualPdRight && (
                      <p className="mt-1 text-xs text-red-600 font-medium">
                        {errors.dualPdRight}
                      </p>
                    )}
                  </div>
                  <div>
                    <label
                      htmlFor="dual-pd-left"
                      className="block text-xs font-medium text-slate-600 mb-1"
                    >
                      Left PD (OS) mm
                    </label>
                    <input
                      id="dual-pd-left"
                      type="number"
                      min={20}
                      max={45}
                      step={0.5}
                      inputMode="decimal"
                      value={form.dualPdLeft}
                      onChange={(e) => {
                        onChange((prev) => ({
                          ...prev,
                          dualPdLeft: e.target.value,
                        }));
                        onClearError('dualPdLeft');
                      }}
                      placeholder="31.5"
                      aria-invalid={Boolean(errors.dualPdLeft)}
                      className={`${
                        errors.dualPdLeft ? inputErrorClass : inputBaseClass
                      } font-mono tabular-nums`}
                    />
                    {errors.dualPdLeft && (
                      <p className="mt-1 text-xs text-red-600 font-medium">
                        {errors.dualPdLeft}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* Section D: Lens & Coating Options */}
          <section
            aria-labelledby="section-d-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200">
              <h2
                id="section-d-title"
                className="text-base font-semibold text-slate-900"
              >
                Section D. Lens &amp; Coating Options
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="lens-type"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Lens Type
                </label>
                <input
                  id="lens-type"
                  type="text"
                  list="lens-type-suggestions"
                  value={form.lensType}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      lensType: e.target.value,
                    }))
                  }
                  placeholder="e.g. Single Vision, Progressive, Bifocal"
                  className={inputBaseClass}
                />
                <datalist id="lens-type-suggestions">
                  {LENS_TYPE_SUGGESTIONS.map((type) => (
                    <option key={type} value={type} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="lens-index"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Lens Index
                </label>
                <input
                  id="lens-index"
                  type="text"
                  list="lens-index-suggestions"
                  value={form.lensIndex}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      lensIndex: e.target.value,
                    }))
                  }
                  placeholder="e.g. 1.56 Standard, 1.61 Thin, 1.67 Super Thin"
                  className={inputBaseClass}
                />
                <datalist id="lens-index-suggestions">
                  {LENS_INDEX_SUGGESTIONS.map((idx) => (
                    <option key={idx} value={idx} />
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="coatings-input"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Coatings &amp; Treatments
                </label>
                <input
                  id="coatings-input"
                  type="text"
                  list="coating-suggestions"
                  value={form.coatings}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, coatings: e.target.value }))
                  }
                  placeholder="e.g. Anti-Reflective (AR), Blue Light Filter, UV400"
                  className={inputBaseClass}
                />
                <datalist id="coating-suggestions">
                  {COATING_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
                <p className="mt-1.5 text-xs text-slate-500">
                  Examples: Anti-Reflective (AR), Blue Light Filter, Photochromic / Transitions, UV400, Hydrophobic / Oleophobic, Tint / Polarized
                </p>
              </div>
            </div>
          </section>

          {/* Section E: Shipping, Destination & Courier */}
          <section
            aria-labelledby="section-e-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
              <h2
                id="section-e-title"
                className="text-base font-semibold text-slate-900"
              >
                Section E. Shipping, Destination &amp; Courier
              </h2>
              <span className="text-xs text-slate-500">
                Invoice, receipt, courier, dates, recipient &amp; sender details
              </span>
            </div>

            {/* Invoice, Receipt, Courier, Delivery Service & Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-6 mb-6 border-b border-slate-200">
              <div>
                <label
                  htmlFor="invoice-number"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Invoice
                </label>
                <input
                  id="invoice-number"
                  type="text"
                  value={form.invoiceNumber}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, invoiceNumber: e.target.value }))
                  }
                  placeholder="e.g. INV-2026-0142"
                  className={`${inputBaseClass} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="receipt-number"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Receipt
                </label>
                <input
                  id="receipt-number"
                  type="text"
                  value={form.receiptNumber}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      receiptNumber: e.target.value,
                    }))
                  }
                  placeholder="e.g. RCP-88901234 / Waybill"
                  className={`${inputBaseClass} font-mono`}
                />
              </div>

              <div>
                <label
                  htmlFor="courier-carrier"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Courier / Carrier
                </label>
                <input
                  id="courier-carrier"
                  type="text"
                  list="courier-suggestions"
                  value={form.courier}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, courier: e.target.value }))
                  }
                  placeholder="e.g. JNE, SiCepat, GoSend, DHL"
                  className={inputBaseClass}
                />
                <datalist id="courier-suggestions">
                  {COURIER_SUGGESTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="delivery-service"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Delivery Service
                </label>
                <input
                  id="delivery-service"
                  type="text"
                  list="delivery-method-suggestions"
                  value={form.deliveryMethod}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      deliveryMethod: e.target.value,
                    }))
                  }
                  placeholder="e.g. Regular, Express, Same Day"
                  className={inputBaseClass}
                />
                <datalist id="delivery-method-suggestions">
                  {DELIVERY_METHOD_OPTIONS.map((item) => (
                    <option key={item} value={item} />
                  ))}
                </datalist>
              </div>

              <div>
                <label
                  htmlFor="shipping-date"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Shipping Date
                </label>
                <input
                  id="shipping-date"
                  type="date"
                  value={form.shippingDate}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, shippingDate: e.target.value }))
                  }
                  className={`${inputBaseClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label
                  htmlFor="delivery-date"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Delivery Date
                </label>
                <input
                  id="delivery-date"
                  type="date"
                  value={form.deliveryDate}
                  onChange={(e) =>
                    onChange((prev) => ({ ...prev, deliveryDate: e.target.value }))
                  }
                  className={`${inputBaseClass} font-mono tabular-nums`}
                />
              </div>
            </div>

            {/* Destination: Recipient (Attn.) */}
            <div className="space-y-4 pb-6 mb-6 border-b border-slate-200">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    Recipient (Attn.)
                  </h3>
                  <p className="text-xs text-slate-500">
                    Destination recipient name, phone, and shipping address
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyClientToRecipient}
                  className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600"
                >
                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                  Copy from Client Info
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="recipient-name"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Recipient Name
                  </label>
                  <input
                    id="recipient-name"
                    type="text"
                    value={form.recipientName}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        recipientName: e.target.value,
                      }))
                    }
                    placeholder="Recipient full name"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="recipient-phone"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Recipient Phone
                  </label>
                  <input
                    id="recipient-phone"
                    type="tel"
                    value={form.recipientPhone}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        recipientPhone: e.target.value,
                      }))
                    }
                    placeholder="Recipient phone / WhatsApp"
                    className={inputBaseClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="recipient-address"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Recipient Shipping Address
                  </label>
                  <textarea
                    id="recipient-address"
                    rows={2}
                    value={form.recipientAddress}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        recipientAddress: e.target.value,
                      }))
                    }
                    placeholder="Full shipping destination address"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>
            </div>

            {/* Destination: Sender (On Behalf Of) */}
            <div className="space-y-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Sender Details (On Behalf Of)
                </h3>
                <p className="text-xs text-slate-500">
                  Origin sender name, phone, and address for shipping labels
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label
                    htmlFor="sender-name"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Sender Name
                  </label>
                  <input
                    id="sender-name"
                    type="text"
                    value={form.senderName}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        senderName: e.target.value,
                      }))
                    }
                    placeholder="Clinic, store, or sender name"
                    className={inputBaseClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor="sender-phone"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Sender Phone
                  </label>
                  <input
                    id="sender-phone"
                    type="tel"
                    value={form.senderPhone}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        senderPhone: e.target.value,
                      }))
                    }
                    placeholder="Sender contact number"
                    className={inputBaseClass}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label
                    htmlFor="sender-address"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Sender Address
                  </label>
                  <textarea
                    id="sender-address"
                    rows={2}
                    value={form.senderAddress}
                    onChange={(e) =>
                      onChange((prev) => ({
                        ...prev,
                        senderAddress: e.target.value,
                      }))
                    }
                    placeholder="Sender / return address"
                    className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section F: Pricing (Sale Price, Cost of Goods Purchased, Profit / Loss) & Notes */}
          <section
            aria-labelledby="section-f-title"
            className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
          >
            <div className="pb-4 mb-5 border-b border-slate-200 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1 sm:gap-4">
              <h2
                id="section-f-title"
                className="text-base font-semibold text-slate-900"
              >
                Section F. Pricing (Sale Price, COGS, Profit / Loss) &amp; Notes
              </h2>
              <span className="text-xs text-slate-500">
                Denominated in IDR (Rp) · Excluded from Lab Spec Sheet
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-5">
              <div>
                <label
                  htmlFor="sale-price"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Sale Price (Rp)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-500"
                  >
                    Rp
                  </span>
                  <input
                    id="sale-price"
                    type="number"
                    min={0}
                    step="1000"
                    inputMode="numeric"
                    value={form.salePrice}
                    onChange={(e) => {
                      onChange((prev) => ({ ...prev, salePrice: e.target.value }));
                      onClearError('salePrice');
                    }}
                    placeholder="0"
                    aria-invalid={Boolean(errors.salePrice)}
                    className={`${
                      errors.salePrice ? inputErrorClass : inputBaseClass
                    } pl-10 font-mono tabular-nums`}
                  />
                </div>
                {errors.salePrice && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.salePrice}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="cogs-amount"
                  className="block text-sm font-medium text-slate-700 mb-1.5"
                >
                  Cost of Goods Purchased (Rp)
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 font-mono text-xs font-semibold text-slate-500"
                  >
                    Rp
                  </span>
                  <input
                    id="cogs-amount"
                    type="number"
                    min={0}
                    step="1000"
                    inputMode="numeric"
                    value={form.cogs}
                    onChange={(e) => {
                      onChange((prev) => ({ ...prev, cogs: e.target.value }));
                      onClearError('cogs');
                    }}
                    placeholder="0"
                    aria-invalid={Boolean(errors.cogs)}
                    className={`${
                      errors.cogs ? inputErrorClass : inputBaseClass
                    } pl-10 font-mono tabular-nums`}
                  />
                </div>
                {errors.cogs && (
                  <p className="mt-1 text-xs text-red-600 font-medium">
                    {errors.cogs}
                  </p>
                )}
              </div>
            </div>

            <div className="mb-5 p-4 rounded-lg bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="block text-xs font-medium text-slate-500">
                  Sale Price
                </span>
                <span
                  data-testid="sale-price-display"
                  className="font-mono tabular-nums text-lg font-semibold text-slate-900"
                >
                  {formatRupiah(pricing.salePrice)}
                </span>
              </div>
              <div className="text-right">
                <span className="block text-xs font-medium text-slate-500">
                  Profit / Loss (Sale Price − COGS)
                </span>
                <span
                  data-testid="profit-loss-value"
                  className={`font-mono tabular-nums text-xl font-bold ${
                    pricing.profitLoss < 0 ? 'text-red-700' : 'text-teal-700'
                  }`}
                >
                  {formatRupiah(pricing.profitLoss)}
                  {pricing.profitLoss < 0 ? ' (Loss)' : ''}
                  {pricing.marginPercent !== null && (
                    <span className="text-slate-500 font-normal text-sm ml-1.5">
                      ({pricing.marginPercent}%)
                    </span>
                  )}
                </span>
              </div>
            </div>

            <div>
              <label
                htmlFor="lab-notes"
                className="block text-sm font-medium text-slate-700 mb-1.5"
              >
                Special Lab / Fitting Notes
              </label>
              <textarea
                id="lab-notes"
                rows={3}
                value={form.notes}
                onChange={(e) =>
                  onChange((prev) => ({ ...prev, notes: e.target.value }))
                }
                placeholder="Segment height, edge polish, pantoscopic tilt, prism, or special rush instructions..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm transition-colors focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-600/20"
              />
            </div>
          </section>
        </div>

        {/* Sticky Live Order Summary & Primary Submit Rail */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-5">
            <div className="pb-4 border-b border-slate-200">
              <p className="text-xs font-medium text-slate-500">
                Live Order Summary
              </p>
              <p className="font-mono tabular-nums text-base font-semibold text-slate-900 mt-0.5">
                {form.orderId.trim() || '—'}
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                <span>{form.status}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{form.orderDate}</span>
                {form.orderVersion.trim() && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono">{form.orderVersion.trim()}</span>
                  </>
                )}
              </div>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Client</span>
                <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                  {form.customerName.trim() || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Frame</span>
                <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                  {effectiveBrand ? `${effectiveBrand} ` : ''}
                  {form.frameSku.trim() || '—'}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Lens</span>
                <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                  {[form.lensType.trim(), form.lensIndex.trim()]
                    .filter(Boolean)
                    .join(' · ') || '—'}
                </span>
              </div>
              {(form.courier.trim() || form.invoiceNumber.trim() || form.receiptNumber.trim()) && (
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">Dispatch</span>
                  <span className="font-medium text-slate-900 text-right truncate max-w-[180px]">
                    {[form.courier.trim(), form.deliveryMethod.trim()]
                      .filter(Boolean)
                      .join(' · ') ||
                      form.invoiceNumber.trim() ||
                      form.receiptNumber.trim()}
                  </span>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-slate-200">
              <p className="text-xs font-medium text-slate-500 mb-2">
                Rx Preview
              </p>
              <div className="font-mono tabular-nums text-xs space-y-1.5 text-slate-800 bg-slate-50 rounded-lg p-3 border border-slate-200">
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-600">OD</span>
                  <span>
                    {form.od.sph} / {form.od.cyl}
                    {form.od.axis ? ` × ${form.od.axis}°` : ''}
                    {form.od.add ? ` ADD ${form.od.add}` : ''}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-semibold text-slate-600">OS</span>
                  <span>
                    {form.os.sph} / {form.os.cyl}
                    {form.os.axis ? ` × ${form.os.axis}°` : ''}
                    {form.os.add ? ` ADD ${form.os.add}` : ''}
                  </span>
                </div>
                <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-600">
                  <span>PD</span>
                  <span>
                    {form.pdMode === 'single'
                      ? `${form.singlePd || '—'} mm`
                      : `${form.dualPdRight || '—'} / ${form.dualPdLeft || '—'} mm`}
                  </span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-200 space-y-1.5 text-sm">
              <div className="flex justify-between text-slate-600">
                <span>Sale Price</span>
                <span className="font-mono tabular-nums">
                  {formatRupiah(pricing.salePrice)}
                </span>
              </div>
              <div className="flex justify-between text-slate-600">
                <span>Cost of Goods Purchased</span>
                <span className="font-mono tabular-nums">
                  −{formatRupiah(pricing.cogs)}
                </span>
              </div>
              <div className="flex justify-between pt-2 border-t border-slate-200 font-semibold text-slate-900">
                <span>Profit / Loss</span>
                <span
                  className={`font-mono tabular-nums text-base ${
                    pricing.profitLoss < 0 ? 'text-red-700' : 'text-teal-700'
                  }`}
                >
                  {formatRupiah(pricing.profitLoss)}
                </span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-600 focus-visible:ring-offset-2"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  Posting to Google Sheets...
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  Submit Order
                </>
              )}
            </button>
          </div>
        </aside>
      </div>
    </form>
  );
}
