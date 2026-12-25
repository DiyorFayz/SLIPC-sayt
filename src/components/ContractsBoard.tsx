'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ContractStatus, LabContract } from '@/data/contractsData';
import {
  CABINET_STAFF_OPTIONS,
  CONTRACT_STATUS_LABELS,
  ContractTrackingPatch,
  matchesStaffPerformer,
  toggleStaffInPerformers,
} from '@/lib/staffContracts';
import {
  ArrowUpDown,
  Calendar,
  Check,
  ChevronDown,
  ClipboardList,
  Clock,
  Hash,
  Package,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  Wallet,
  X,
} from 'lucide-react';

interface ContractsBoardProps {
  contracts: LabContract[];
  onStatusChange: (id: string, newStatus: ContractStatus) => void | Promise<void>;
  onSaveEdit?: (updated: LabContract) => void | Promise<void>;
  onCreateContract?: (created: LabContract) => void | Promise<void>;
  onDeleteContract?: (id: string) => void | Promise<void>;
  onUpdateTracking?: (
    id: string,
    patch: ContractTrackingPatch
  ) => void | Promise<void>;
  nextTr?: number;
  defaultPerformers?: string;
  canChangeStatus?: boolean;
  emptyMessage?: string;
}

type TrackingFieldKey =
  | 'arrival'
  | 'productId'
  | 'analyticNumbers'
  | 'analyticDate';

function formatDisplayDate(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(val);
  if (isoMatch) {
    return `${isoMatch[3]}.${isoMatch[2]}.${isoMatch[1]}`;
  }
  return val;
}

function parseNumericAmount(val: string | undefined): number {
  const cleaned = (val || '').replace(/,/g, '.').replace(/[^\d.]/g, '');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function parseContractTotalAmount(contract: LabContract): number {
  const raw = parseNumericAmount(contract.rawAmount);
  if (raw > 0) return raw;
  return parseNumericAmount(contract.amount);
}

function formatSum(value: number): string {
  return `${Math.max(0, Math.round(value)).toLocaleString('ru-RU')} so'm`;
}

function getContractPaymentMetrics(contract: LabContract): {
  totalAmount: number;
  exactPaid: number;
  effectivePct: number;
  debtAmount: number;
  isFullyPaid: boolean;
} {
  const totalAmount = parseContractTotalAmount(contract);
  const pctFromField = Math.min(
    100,
    Math.max(0, Math.round(Number(contract.paymentPercent) || 0))
  );
  const exactPaid =
    typeof contract.paidAmount === 'number' && contract.paidAmount > 0
      ? Math.round(contract.paidAmount)
      : totalAmount > 0
      ? Math.round((totalAmount * pctFromField) / 100)
      : 0;
  const effectivePct =
    totalAmount > 0 &&
    typeof contract.paidAmount === 'number' &&
    contract.paidAmount > 0
      ? Math.min(100, Math.max(0, Math.round((exactPaid / totalAmount) * 100)))
      : pctFromField;
  const debtAmount = totalAmount > 0 ? Math.max(0, totalAmount - exactPaid) : 0;
  const isFullyPaid =
    totalAmount > 0 ? debtAmount === 0 : effectivePct >= 100;

  return { totalAmount, exactPaid, effectivePct, debtAmount, isFullyPaid };
}

function getPaymentColorStyle(rawPercent?: number) {
  const pct = Math.min(100, Math.max(0, Math.round(Number(rawPercent) || 0)));
  // Interpolate hue smoothly from 0 (Deep Vivid Red) at 0% to 45 (Rich Gold) at 100%
  const hue = Math.round((pct / 100) * 45);
  return {
    pct,
    gradient: `linear-gradient(145deg, hsl(${hue}, 92%, 46%) 0%, hsl(${hue}, 95%, 34%) 100%)`,
    borderColor: `hsl(${hue}, 90%, 26%)`,
    shadow: `0 4px 0 hsl(${hue}, 90%, 22%), 0 8px 16px -4px hsla(${hue}, 85%, 24%, 0.45), inset 0 1px 0 rgba(255,255,255,0.38)`,
    barColor: `linear-gradient(90deg, rgba(255,255,255,0.85) 0%, #FFFFFF 100%)`,
    badgeBg: `hsla(${hue}, 92%, 94%, 0.95)`,
    badgeBorder: `hsla(${hue}, 82%, 58%, 0.55)`,
    textColor: `hsl(${hue}, 78%, 26%)`,
  };
}

function toDateInputValue(raw?: string): string {
  const val = (raw || '').trim();
  if (!val) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(val)) return val;
  const dotMatch = /^(\d{2})\.(\d{2})\.(\d{4})$/.exec(val);
  if (dotMatch) {
    return `${dotMatch[3]}-${dotMatch[2]}-${dotMatch[1]}`;
  }
  return '';
}

function parseAnalyticNumbers(raw?: string): string[] {
  if (!raw) return [];
  return raw
    .split(/[,;\n]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function serializeAnalyticNumbers(items: string[], extraDraft?: string): string {
  const combined = [...items];
  if (extraDraft && extraDraft.trim()) {
    for (const part of parseAnalyticNumbers(extraDraft)) {
      if (!combined.includes(part)) combined.push(part);
    }
  }
  return combined.join(', ');
}

interface ContractTrackingFieldsEditorProps {
  value: ContractTrackingPatch;
  onChange: (next: ContractTrackingPatch) => void;
  analyticDraft: string;
  onAnalyticDraftChange: (value: string) => void;
  onAddAnalyticTag: () => void;
  onRemoveAnalyticTag: (tag: string) => void;
  highlightedField?: TrackingFieldKey;
}

const ContractTrackingFieldsEditor: React.FC<
  ContractTrackingFieldsEditorProps
> = ({
  value,
  onChange,
  analyticDraft,
  onAnalyticDraftChange,
  onAddAnalyticTag,
  onRemoveAnalyticTag,
  highlightedField,
}) => {
  const tags = parseAnalyticNumbers(value.analyticListNumbers);
  const highlightRing = (field: TrackingFieldKey) =>
    highlightedField === field
      ? 'border-[#108A54] bg-[#EBF7F1]/50 ring-2 ring-[#108A54]/20'
      : 'border-slate-200 bg-white';

  return (
    <div className="space-y-3">
      {/* 1. Mahsulot kelganligi holati va sanasi */}
      <div className={`p-3 rounded-xl border transition-all ${highlightRing('arrival')}`}>
        <label className="text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 mb-2">
          <Package className="w-3.5 h-3.5 text-[#108A54]" />
          <span>1. Mahsulot kelganligi holati</span>
        </label>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                productArrived: false,
                productArrivedDate: '',
              })
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              !value.productArrived
                ? 'bg-amber-100 text-amber-900 border-amber-400 shadow-xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            ⏳ Kelmagan
          </button>
          <button
            type="button"
            onClick={() =>
              onChange({
                ...value,
                productArrived: true,
              })
            }
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
              value.productArrived
                ? 'bg-emerald-600 text-white border-emerald-700 shadow-xs'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
            }`}
          >
            ✅ Kelgan
          </button>

          {value.productArrived && (
            <div className="flex items-center gap-2 ml-auto">
              <span className="text-[11px] font-medium text-slate-600">
                Kelgan sanasi:
              </span>
              <input
                type="date"
                value={toDateInputValue(value.productArrivedDate)}
                onChange={(e) =>
                  onChange({
                    ...value,
                    productArrivedDate: e.target.value,
                  })
                }
                className="px-2.5 py-1 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54]"
              />
            </div>
          )}
        </div>
      </div>

      {/* 2. Mahsulot ID raqami */}
      <div className={`p-3 rounded-xl border transition-all ${highlightRing('productId')}`}>
        <label className="text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 mb-1.5">
          <Hash className="w-3.5 h-3.5 text-[#108A54]" />
          <span>2. Mahsulot ID raqami</span>
        </label>
        <input
          type="text"
          value={value.productId}
          onChange={(e) =>
            onChange({
              ...value,
              productId: e.target.value,
            })
          }
          placeholder="Masalan: PRD-2026-014"
          className="w-full px-3 py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
        />
      </div>

      {/* 3. Analitik list raqamlari (bir nechta bo'lishi mumkin) */}
      <div className={`p-3 rounded-xl border transition-all ${highlightRing('analyticNumbers')}`}>
        <label className="text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 mb-1.5">
          <ClipboardList className="w-3.5 h-3.5 text-[#108A54]" />
          <span>3. Analitik list raqami (bir nechta qo&apos;shish mumkin)</span>
        </label>

        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mb-2">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0F2942] text-white text-xs font-mono font-semibold"
              >
                <span>{tag}</span>
                <button
                  type="button"
                  onClick={() => onRemoveAnalyticTag(tag)}
                  className="text-white/75 hover:text-white cursor-pointer"
                  title="Olib tashlash"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="flex items-center gap-2">
          <input
            type="text"
            value={analyticDraft}
            onChange={(e) => onAnalyticDraftChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                onAddAnalyticTag();
              }
            }}
            placeholder="Raqam yozing (masalan: AL-101, AL-102)"
            className="flex-1 px-3 py-2 text-xs sm:text-sm font-mono border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
          />
          <button
            type="button"
            onClick={onAddAnalyticTag}
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Qo&apos;shish</span>
          </button>
        </div>
      </div>

      {/* 4. Analitik list olingan sanasi */}
      <div className={`p-3 rounded-xl border transition-all ${highlightRing('analyticDate')}`}>
        <label className="text-xs font-semibold text-[#0F2942] flex items-center gap-1.5 mb-1.5">
          <Calendar className="w-3.5 h-3.5 text-[#108A54]" />
          <span>4. Analitik list olingan sanasi</span>
        </label>
        <div className="flex items-center gap-2">
          <input
            type="date"
            value={toDateInputValue(value.analyticListDate)}
            onChange={(e) =>
              onChange({
                ...value,
                analyticListDate: e.target.value,
              })
            }
            className="flex-1 px-3 py-2 text-xs sm:text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
          />
          {value.analyticListDate && (
            <button
              type="button"
              onClick={() => onChange({ ...value, analyticListDate: '' })}
              className="px-2.5 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Tozalash
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

function formatContractAmount(amount: string): {
  formatted: string;
  rawAmount: string;
} {
  const trimmed = amount.trim();
  if (!trimmed) {
    return { formatted: '—', rawAmount: '' };
  }
  const numOnly = trimmed.replace(/[^\d]/g, '');
  if (!trimmed.toLowerCase().includes("so'm")) {
    if (numOnly) {
      return {
        formatted: `${Number(numOnly).toLocaleString('ru-RU')} so'm`,
        rawAmount: numOnly,
      };
    }
    return { formatted: `${trimmed} so'm`, rawAmount: '' };
  }
  return { formatted: trimmed, rawAmount: numOnly };
}

const GLASS_CONTRACT_STATUS_STYLES: Record<
  ContractStatus,
  {
    card: string;
    headerBorder: string;
    innerBox: string;
    select: string;
    tag: string;
  }
> = {
  hali_boshlanmagan: {
    card: 'bg-gradient-to-br from-amber-100 via-yellow-100 to-amber-200/95 border-amber-400 shadow-[0_5px_0_#D97706,0_12px_24px_-6px_rgba(217,119,6,0.28),inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5',
    headerBorder: 'border-amber-400/70',
    innerBox: 'bg-white/60 backdrop-blur-sm border-amber-400/70 shadow-inner',
    select: 'bg-amber-300 text-amber-950 border-amber-500 focus:ring-amber-400 shadow-xs',
    tag: 'bg-amber-300 text-amber-950 border-amber-500/80 shadow-xs',
  },
  jarayonda: {
    card: 'bg-gradient-to-br from-sky-100 via-blue-100 to-sky-200/95 border-blue-400 shadow-[0_5px_0_#0284C7,0_12px_24px_-6px_rgba(2,132,199,0.28),inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5',
    headerBorder: 'border-blue-400/70',
    innerBox: 'bg-white/60 backdrop-blur-sm border-blue-400/70 shadow-inner',
    select: 'bg-blue-300 text-blue-950 border-blue-500 focus:ring-blue-400 shadow-xs',
    tag: 'bg-blue-300 text-blue-950 border-blue-500/80 shadow-xs',
  },
  tugallangan: {
    card: 'bg-gradient-to-br from-emerald-100 via-green-100 to-emerald-200/95 border-emerald-400 shadow-[0_5px_0_#059669,0_12px_24px_-6px_rgba(5,150,105,0.28),inset_0_1px_0_rgba(255,255,255,0.8)] hover:-translate-y-0.5',
    headerBorder: 'border-emerald-400/70',
    innerBox: 'bg-white/60 backdrop-blur-sm border-emerald-400/70 shadow-inner',
    select: 'bg-emerald-300 text-emerald-950 border-emerald-500 focus:ring-emerald-400 shadow-xs',
    tag: 'bg-emerald-300 text-emerald-950 border-emerald-500/80 shadow-xs',
  },
};

/**
 * Shared contracts listing, filtering, sorting, status toggling, creation,
 * and editing UI used by individual employee cabinet pages.
 */
export const ContractsBoard: React.FC<ContractsBoardProps> = ({
  contracts,
  onStatusChange,
  onSaveEdit,
  onCreateContract,
  onDeleteContract,
  onUpdateTracking,
  nextTr,
  defaultPerformers = 'Sharipov A.T.',
  canChangeStatus = false,
  emptyMessage = 'Shartnoma topilmadi',
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'unpaid'>(
    'all'
  );
  const [paymentMenuOpen, setPaymentMenuOpen] = useState(false);
  const paymentMenuRef = useRef<HTMLDivElement | null>(null);
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');

  useEffect(() => {
    if (!paymentMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (
        paymentMenuRef.current &&
        !paymentMenuRef.current.contains(event.target as Node)
      ) {
        setPaymentMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    return () => document.removeEventListener('mousedown', handleOutsideClick);
  }, [paymentMenuOpen]);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [modalMode, setModalMode] = useState<'create' | 'edit' | null>(null);
  const [editingContract, setEditingContract] = useState<LabContract | null>(null);
  const [formData, setFormData] = useState<LabContract | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingBusy, setSavingBusy] = useState(false);
  const [deletingContract, setDeletingContract] =
    useState<LabContract | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  const [trackingContract, setTrackingContract] =
    useState<LabContract | null>(null);
  const [trackingField, setTrackingField] =
    useState<TrackingFieldKey>('arrival');
  const [trackingForm, setTrackingForm] =
    useState<ContractTrackingPatch | null>(null);
  const [analyticDraft, setAnalyticDraft] = useState('');
  const [modalAnalyticDraft, setModalAnalyticDraft] = useState('');
  const [trackingError, setTrackingError] = useState<string | null>(null);
  const [savingTracking, setSavingTracking] = useState(false);

  const [paymentContract, setPaymentContract] = useState<LabContract | null>(null);
  const [paymentInput, setPaymentInput] = useState<string>('0');
  const [savingPayment, setSavingPayment] = useState(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);

  const showNotice = (msg: string, ms = 2500) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), ms);
  };

  const handleStatusChange = async (id: string, newStatus: ContractStatus) => {
    if (!canChangeStatus) return;
    try {
      await onStatusChange(id, newStatus);
      showNotice(`Holat o'zgartirildi: "${CONTRACT_STATUS_LABELS[newStatus]}"`);
    } catch (err: any) {
      showNotice(err?.message || "Holatni o'zgartirishda xatolik yuz berdi.", 3500);
    }
  };

  const handleOpenCreate = () => {
    if (!onCreateContract) return;
    const computedTr =
      nextTr ??
      (contracts.length > 0 ? Math.max(...contracts.map((c) => c.tr || 0)) : 0) +
        1;
    setEditingContract(null);
    setFormError(null);
    setModalAnalyticDraft('');
    setFormData({
      id: `contract-${Date.now()}`,
      tr: computedTr,
      number: `Shartnoma-IFB №26-${computedTr < 10 ? '0' + computedTr : computedTr}`,
      period: '01.01.2026-31.12.2026',
      amount: '',
      rawAmount: '',
      subject: '',
      performers: defaultPerformers,
      client: '',
      phone: '',
      status: 'jarayonda',
      productArrived: false,
      productArrivedDate: '',
      productId: '',
      analyticListNumbers: '',
      analyticListDate: '',
    });
    setModalMode('create');
  };

  const handleOpenEdit = (contract: LabContract) => {
    if (!onSaveEdit) return;
    setEditingContract(contract);
    setFormError(null);
    setModalAnalyticDraft('');
    setFormData({
      ...contract,
      productArrived: Boolean(contract.productArrived),
      productArrivedDate: contract.productArrivedDate ?? '',
      productId: contract.productId ?? '',
      analyticListNumbers: contract.analyticListNumbers ?? '',
      analyticListDate: contract.analyticListDate ?? '',
    });
    setModalMode('edit');
  };

  const handleCloseModal = () => {
    setModalMode(null);
    setEditingContract(null);
    setFormData(null);
    setModalAnalyticDraft('');
    setFormError(null);
  };

  const handleOpenTracking = (
    contract: LabContract,
    field: TrackingFieldKey
  ) => {
    if (!onUpdateTracking) return;
    setTrackingContract(contract);
    setTrackingField(field);
    setAnalyticDraft('');
    setTrackingError(null);
    setTrackingForm({
      productArrived: Boolean(contract.productArrived),
      productArrivedDate: toDateInputValue(contract.productArrivedDate),
      productId: contract.productId ?? '',
      analyticListNumbers: contract.analyticListNumbers ?? '',
      analyticListDate: toDateInputValue(contract.analyticListDate),
    });
  };

  const handleCloseTracking = () => {
    setTrackingContract(null);
    setTrackingForm(null);
    setAnalyticDraft('');
    setTrackingError(null);
  };

  const handleOpenPayment = (contract: LabContract) => {
    if (!onUpdateTracking) return;
    const pct = Math.min(100, Math.max(0, Math.round(Number(contract.paymentPercent) || 0)));
    const total = parseContractTotalAmount(contract);
    const initialPaid =
      typeof contract.paidAmount === 'number' && contract.paidAmount > 0
        ? Math.round(contract.paidAmount)
        : total > 0
        ? Math.round((total * pct) / 100)
        : pct;
    setPaymentContract(contract);
    setPaymentInput(String(initialPaid));
    setPaymentError(null);
  };

  const handleClosePayment = () => {
    setPaymentContract(null);
    setPaymentError(null);
  };

  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentContract || !onUpdateTracking) return;
    const total = parseContractTotalAmount(paymentContract);
    const cleaned = Number(String(paymentInput).replace(/[^\d.]/g, ''));
    if (Number.isNaN(cleaned) || cleaned < 0) {
      setPaymentError("Iltimos, to'g'ri summa kiriting.");
      return;
    }

    let nextPct = 0;
    if (total > 0) {
      nextPct = Math.min(100, Math.max(0, Math.round((cleaned / total) * 100)));
    } else {
      if (cleaned > 100) {
        setPaymentError("To'lov foizi 0 dan 100 gacha bo'lishi kerak.");
        return;
      }
      nextPct = Math.round(cleaned);
    }

    setPaymentError(null);
    setSavingPayment(true);
    try {
      const patch: ContractTrackingPatch = {
        productArrived: Boolean(paymentContract.productArrived),
        productArrivedDate: toDateInputValue(paymentContract.productArrivedDate),
        productId: paymentContract.productId ?? '',
        analyticListNumbers: paymentContract.analyticListNumbers ?? '',
        analyticListDate: toDateInputValue(paymentContract.analyticListDate),
        paymentPercent: nextPct,
        paidAmount: total > 0 ? Math.round(cleaned) : undefined,
      };
      await onUpdateTracking(paymentContract.id, patch);
      handleClosePayment();
      showNotice(`To'lov holati saqlandi: ${nextPct}%`, 2800);
    } catch (err: any) {
      setPaymentError(err?.message || "Saqlashda xatolik yuz berdi.");
    } finally {
      setSavingPayment(false);
    }
  };

  const handleAddAnalyticTagToTracking = () => {
    if (!trackingForm || !analyticDraft.trim()) return;
    const updated = serializeAnalyticNumbers(
      parseAnalyticNumbers(trackingForm.analyticListNumbers),
      analyticDraft
    );
    setTrackingForm({ ...trackingForm, analyticListNumbers: updated });
    setAnalyticDraft('');
  };

  const handleRemoveAnalyticTagFromTracking = (tag: string) => {
    if (!trackingForm) return;
    const filtered = parseAnalyticNumbers(trackingForm.analyticListNumbers).filter(
      (item) => item !== tag
    );
    setTrackingForm({
      ...trackingForm,
      analyticListNumbers: filtered.join(', '),
    });
  };

  const handleAddAnalyticTagToModal = () => {
    if (!formData || !modalAnalyticDraft.trim()) return;
    const updated = serializeAnalyticNumbers(
      parseAnalyticNumbers(formData.analyticListNumbers),
      modalAnalyticDraft
    );
    setFormData({ ...formData, analyticListNumbers: updated });
    setModalAnalyticDraft('');
  };

  const handleRemoveAnalyticTagFromModal = (tag: string) => {
    if (!formData) return;
    const filtered = parseAnalyticNumbers(formData.analyticListNumbers).filter(
      (item) => item !== tag
    );
    setFormData({
      ...formData,
      analyticListNumbers: filtered.join(', '),
    });
  };

  const handleSubmitTracking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingContract || !trackingForm || !onUpdateTracking) return;
    setTrackingError(null);
    setSavingTracking(true);

    try {
      const normalizedNumbers = serializeAnalyticNumbers(
        parseAnalyticNumbers(trackingForm.analyticListNumbers),
        analyticDraft
      );
      const patch: ContractTrackingPatch = {
        productArrived: trackingForm.productArrived,
        productArrivedDate: trackingForm.productArrived
          ? trackingForm.productArrivedDate.trim()
          : '',
        productId: trackingForm.productId.trim(),
        analyticListNumbers: normalizedNumbers,
        analyticListDate: trackingForm.analyticListDate.trim(),
      };
      await onUpdateTracking(trackingContract.id, patch);
      handleCloseTracking();
      showNotice("Shartnoma ko'rsatkichlari saqlandi!", 2800);
    } catch (err: any) {
      setTrackingError(err?.message || "Saqlashda xatolik yuz berdi.");
    } finally {
      setSavingTracking(false);
    }
  };

  const handleTogglePerformer = (staffId: string) => {
    if (!formData) return;
    setFormData({
      ...formData,
      performers: toggleStaffInPerformers(formData.performers, staffId),
    });
  };

  const handleSubmitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData) return;
    setFormError(null);
    setSavingBusy(true);

    try {
      const normalizedNumbers = serializeAnalyticNumbers(
        parseAnalyticNumbers(formData.analyticListNumbers),
        modalAnalyticDraft
      );
      if (modalMode === 'create' && onCreateContract) {
        const { formatted, rawAmount } = formatContractAmount(formData.amount);
        const created: LabContract = {
          ...formData,
          amount: formatted,
          rawAmount: rawAmount || formData.rawAmount,
          status: canChangeStatus ? formData.status : 'jarayonda',
          productArrived: Boolean(formData.productArrived),
          productArrivedDate: formData.productArrived
            ? (formData.productArrivedDate || '').trim()
            : '',
          productId: (formData.productId || '').trim(),
          analyticListNumbers: normalizedNumbers,
          analyticListDate: (formData.analyticListDate || '').trim(),
        };
        await onCreateContract(created);
        handleCloseModal();
        showNotice("Yangi shartnoma muvaffaqiyatli yaratildi!", 3000);
        return;
      }

      if (modalMode === 'edit' && editingContract && onSaveEdit) {
        const { formatted, rawAmount } = formatContractAmount(formData.amount);
        const updated: LabContract = {
          ...formData,
          amount: formatted,
          rawAmount: rawAmount || formData.rawAmount,
          status: canChangeStatus ? formData.status : editingContract.status,
          productArrived: Boolean(formData.productArrived),
          productArrivedDate: formData.productArrived
            ? (formData.productArrivedDate || '').trim()
            : '',
          productId: (formData.productId || '').trim(),
          analyticListNumbers: normalizedNumbers,
          analyticListDate: (formData.analyticListDate || '').trim(),
        };
        await onSaveEdit(updated);
        handleCloseModal();
        showNotice("Shartnoma ma'lumotlari muvaffaqiyatli saqlandi!", 3000);
      }
    } catch (err: any) {
      setFormError(err?.message || "Saqlashda xatolik yuz berdi.");
    } finally {
      setSavingBusy(false);
    }
  };

  const filteredContracts = useMemo(() => {
    const list = contracts.filter((c) => {
      const matchesStatus = statusFilter === 'all' || c.status === statusFilter;
      if (!matchesStatus) return false;

      if (paymentFilter !== 'all') {
        const { isFullyPaid } = getContractPaymentMetrics(c);
        if (paymentFilter === 'paid' && !isFullyPaid) return false;
        if (paymentFilter === 'unpaid' && isFullyPaid) return false;
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      return (
        c.number.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.client.toLowerCase().includes(q) ||
        (c.performers || '').toLowerCase().includes(q) ||
        (c.productId || '').toLowerCase().includes(q) ||
        (c.analyticListNumbers || '').toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      if (sortOrder === 'asc') {
        return (
          a.number.localeCompare(b.number, undefined, {
            numeric: true,
            sensitivity: 'base',
          }) || a.tr - b.tr
        );
      }
      return (
        b.number.localeCompare(a.number, undefined, {
          numeric: true,
          sensitivity: 'base',
        }) || b.tr - a.tr
      );
    });
  }, [contracts, statusFilter, paymentFilter, searchQuery, sortOrder]);

  const stats = useMemo(() => {
    const total = contracts.length;
    const inProgress = contracts.filter((c) => c.status === 'jarayonda').length;
    const completed = contracts.filter((c) => c.status === 'tugallangan').length;
    const pending = contracts.filter((c) => c.status === 'hali_boshlanmagan').length;
    const paid = contracts.filter((c) => getContractPaymentMetrics(c).isFullyPaid).length;
    const unpaid = total - paid;
    return { total, inProgress, completed, pending, paid, unpaid };
  }, [contracts]);

  return (
    <>
      {actionNotice && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F2942] text-white px-4 py-2.5 rounded-xl shadow-xl flex items-center gap-2 text-xs font-medium border border-slate-700 animate-in fade-in">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{actionNotice}</span>
        </div>
      )}

      {/* Filter Tabs & Search Bar & Sort */}
      <div className="bg-white rounded-2xl border border-[#DDE2EF] p-4 sm:p-5 mb-6 shadow-xs flex flex-col gap-3">
        {/* Row 1: Status Filter Tabs (left) + Payment Filter, Sort & Compact Search (right) */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setStatusFilter('all')}
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shadow-xs ${
                statusFilter === 'all'
                  ? 'bg-[#0F2942] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Barchasi ({stats.total})
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'jarayonda' ? 'all' : 'jarayonda'
                )
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'jarayonda'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
              <span>Jarayonda ({stats.inProgress})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'hali_boshlanmagan' ? 'all' : 'hali_boshlanmagan'
                )
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'hali_boshlanmagan'
                  ? 'bg-yellow-400 text-yellow-950 shadow-sm'
                  : 'bg-yellow-50 text-yellow-800 border border-yellow-300 hover:bg-yellow-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-yellow-500" />
              <span>Hali boshlanmagan ({stats.pending})</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((prev) =>
                  prev === 'tugallangan' ? 'all' : 'tugallangan'
                )
              }
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                statusFilter === 'tugallangan'
                  ? 'bg-green-600 text-white shadow-sm'
                  : 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-green-500" />
              <span>Tugallangan ({stats.completed})</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="relative" ref={paymentMenuRef}>
              <button
                type="button"
                onClick={() => setPaymentMenuOpen((prev) => !prev)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap ${
                  paymentFilter === 'paid'
                    ? 'bg-emerald-600 text-white border-emerald-700'
                    : paymentFilter === 'unpaid'
                    ? 'bg-rose-600 text-white border-rose-700'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-[#0F2942]'
                }`}
                title="To'lov holati bo'yicha saralash"
              >
                <Wallet
                  className={`w-3.5 h-3.5 ${
                    paymentFilter === 'all' ? 'text-[#108A54]' : 'text-white'
                  }`}
                />
                <span>
                  To&apos;lov holati
                  {paymentFilter === 'paid'
                    ? `: To'langan (${stats.paid})`
                    : paymentFilter === 'unpaid'
                    ? `: To'lanmagan (${stats.unpaid})`
                    : ''}
                </span>
                {paymentFilter !== 'all' ? (
                  <span
                    role="button"
                    tabIndex={0}
                    onClick={(e) => {
                      e.stopPropagation();
                      setPaymentFilter('all');
                      setPaymentMenuOpen(false);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                        setPaymentFilter('all');
                        setPaymentMenuOpen(false);
                      }
                    }}
                    className="ml-0.5 rounded-full p-0.5 hover:bg-black/15"
                    title="Filtrni tozalash"
                  >
                    <X className="w-3 h-3" />
                  </span>
                ) : (
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      paymentMenuOpen ? 'rotate-180' : ''
                    }`}
                  />
                )}
              </button>

              {paymentMenuOpen && (
                <div className="absolute left-0 mt-2 w-60 bg-white rounded-2xl border border-slate-200 shadow-xl p-2 z-30 space-y-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const next = paymentFilter === 'paid' ? 'all' : 'paid';
                      setPaymentFilter(next);
                      setPaymentMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      paymentFilter === 'paid'
                        ? 'bg-emerald-600 text-white shadow-xs'
                        : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          paymentFilter === 'paid' ? 'bg-white' : 'bg-emerald-500'
                        }`}
                      />
                      <span>To&apos;langan (100%)</span>
                    </span>
                    <span className="font-mono font-bold">{stats.paid}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      const next = paymentFilter === 'unpaid' ? 'all' : 'unpaid';
                      setPaymentFilter(next);
                      setPaymentMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      paymentFilter === 'unpaid'
                        ? 'bg-rose-600 text-white shadow-xs'
                        : 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          paymentFilter === 'unpaid' ? 'bg-white' : 'bg-rose-500'
                        }`}
                      />
                      <span>To&apos;lanmagan (qarzi bor)</span>
                    </span>
                    <span className="font-mono font-bold">{stats.unpaid}</span>
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                const nextOrder = sortOrder === 'asc' ? 'desc' : 'asc';
                setSortOrder(nextOrder);
                showNotice(
                  nextOrder === 'asc'
                    ? "Shartnomalar o'sish tartibida joylashtirildi"
                    : "Shartnomalar kamayish tartibida joylashtirildi",
                  2000
                );
              }}
              className="inline-flex items-center justify-center p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2942] shadow-xs transition-all cursor-pointer"
              title="Shartnoma raqami bo'yicha tartiblash"
              aria-label="Tartiblash"
            >
              <ArrowUpDown className="w-4 h-4 text-[#108A54]" />
            </button>

            <div className="relative w-36 sm:w-44">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Qidirish..."
                className="w-full pl-8 pr-3 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54]"
              />
            </div>

            {onCreateContract && (
              <button
                type="button"
                onClick={handleOpenCreate}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap"
                title="Yangi shartnoma yaratish"
              >
                <Plus className="w-4 h-4" />
                <span>Yangi shartnoma</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE2EF] p-12 text-center text-slate-500">
          <p className="text-sm">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {filteredContracts.map((contract) => {
            const statusStyles = GLASS_CONTRACT_STATUS_STYLES[contract.status];

            return (
              <div
                key={contract.id}
                className={`rounded-2xl border px-3.5 py-2.5 sm:px-4 sm:py-3 transition-all duration-200 flex flex-col justify-between gap-2 ${statusStyles.card}`}
              >
                <div
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-1.5 ${statusStyles.headerBorder}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs sm:text-sm font-mono font-bold border ${statusStyles.tag}`}
                    >
                      № {contract.tr}
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold text-[#0F2942]">
                      {contract.number}
                    </span>
                    <span className="text-xs sm:text-sm text-slate-700 font-mono flex items-center gap-1">
                      <Clock className="w-4 h-4 text-slate-600" />
                      {contract.period}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Holati:
                    </span>
                    {canChangeStatus ? (
                      <select
                        value={contract.status}
                        onChange={(e) =>
                          handleStatusChange(
                            contract.id,
                            e.target.value as ContractStatus
                          )
                        }
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border transition-all cursor-pointer focus:outline-none focus:ring-2 ${statusStyles.select}`}
                      >
                        <option value="hali_boshlanmagan">⏳ Hali boshlanmagan</option>
                        <option value="jarayonda">🔄 Jarayonda</option>
                        <option value="tugallangan">✅ Tugallangan</option>
                      </select>
                    ) : (
                      <span
                        title="Holatni faqat Avez Sharipov va Mamadaliyeva K.R. o'zgartira oladi"
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${statusStyles.select}`}
                      >
                        {contract.status === 'hali_boshlanmagan'
                          ? '⏳ Hali boshlanmagan'
                          : contract.status === 'jarayonda'
                          ? '🔄 Jarayonda'
                          : '✅ Tugallangan'}
                      </span>
                    )}

                    {onSaveEdit && (
                      <button
                        onClick={() => handleOpenEdit(contract)}
                        className="p-1 rounded-lg border border-slate-400/50 bg-white/60 text-slate-700 hover:text-[#0F2942] hover:bg-white transition-colors cursor-pointer"
                        title="Shartnomani tahrirlash"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    )}

                    {onDeleteContract && (
                      <button
                        type="button"
                        onClick={() => setDeletingContract(contract)}
                        className="p-1 rounded-lg border border-red-300 bg-red-100/80 text-red-700 hover:text-red-800 hover:bg-red-200 transition-colors cursor-pointer"
                        title="Shartnomani o'chirish"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <h3 className="text-base sm:text-lg font-bold text-[#0F2942] leading-snug font-display">
                    {contract.subject}
                  </h3>
                </div>

                <div
                  className={`p-2.5 sm:p-3 rounded-lg border ${statusStyles.innerBox} text-sm font-body space-y-1.5`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 items-start">
                    <div>
                      <span className="text-xs font-mono text-slate-700 uppercase block mb-0.5">
                        Shartnoma mablag&apos;i:
                      </span>
                      <span className="font-bold text-[#0B663E] font-mono text-sm sm:text-base">
                        {contract.amount}
                      </span>
                    </div>

                    <div>
                      <span className="text-xs font-mono text-slate-700 uppercase block mb-0.5">
                        Buyurtmachi:
                      </span>
                      <span className="font-semibold text-slate-900 flex items-center gap-1.5 text-sm">
                        <User className="w-4 h-4 text-slate-600 shrink-0" />
                        <span>{contract.client || '—'}</span>
                      </span>
                    </div>

                    <div>
                      <span className="text-xs font-mono text-slate-700 uppercase block mb-0.5">
                        Telefon raqami:
                      </span>
                      <span className="font-semibold text-slate-800 font-mono text-sm flex items-center gap-1.5">
                        {contract.phone ? (
                          <>
                            <Phone className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                            <span>{contract.phone}</span>
                          </>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </span>
                    </div>

                    {/* To'lov holati (0% qizil -> 100% oltin) + Qarzdorlik */}
                    {(() => {
                      const { totalAmount, effectivePct, debtAmount } =
                        getContractPaymentMetrics(contract);
                      const payStyle = getPaymentColorStyle(effectivePct);
                      return (
                        <div>
                          <button
                            type="button"
                            onClick={() => onUpdateTracking && handleOpenPayment(contract)}
                            title={
                              onUpdateTracking
                                ? "To'langan summani kiritish"
                                : "Faqat admin tahrirlay oladi"
                            }
                            style={{
                              background: payStyle.gradient,
                              borderColor: payStyle.borderColor,
                              boxShadow: payStyle.shadow,
                            }}
                            className={`w-full text-left px-2.5 py-1.5 rounded-xl border text-white transition-all duration-200 ${
                              onUpdateTracking
                                ? 'cursor-pointer hover:-translate-y-0.5 active:translate-y-[2px]'
                                : 'cursor-default'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1.5">
                              <span className="font-mono font-extrabold text-xs sm:text-sm tracking-wide drop-shadow-xs truncate">
                                <span className="font-semibold text-white/90 uppercase text-[11px] mr-1">
                                  To&apos;lov holati:
                                </span>
                                {payStyle.pct}%
                              </span>
                              {onUpdateTracking && (
                                <Pencil className="w-3.5 h-3.5 text-white/90 shrink-0" />
                              )}
                            </div>
                            <div className="w-full h-1.5 bg-black/25 rounded-full overflow-hidden mt-1 p-[1px] shadow-inner">
                              <div
                                className="h-full rounded-full transition-all duration-300"
                                style={{
                                  width: `${payStyle.pct}%`,
                                  background: payStyle.barColor,
                                }}
                              />
                            </div>
                            {totalAmount > 0 && (
                              <div className="mt-1 text-xs font-mono text-white/95 truncate">
                                {debtAmount > 0
                                  ? `Qarz: ${formatSum(debtAmount)}`
                                  : "To'liq to'langan"}
                              </div>
                            )}
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="pt-1.5 border-t border-black/10">
                    <span className="text-xs font-mono text-slate-700 uppercase font-semibold mr-1.5 inline-block">
                      Ijrochilari:
                    </span>
                    <span className="text-slate-900 font-medium text-sm leading-relaxed">
                      {contract.performers || '—'}
                    </span>
                  </div>

                  {/* 4 ta mahsulot va analitik list tugmachalari */}
                  {(() => {
                    const arrivedDateLabel = formatDisplayDate(
                      contract.productArrivedDate
                    );
                    const analyticTags = parseAnalyticNumbers(
                      contract.analyticListNumbers
                    );
                    const analyticDateLabel = formatDisplayDate(
                      contract.analyticListDate
                    );
                    const getTrackingBtnClass = (isDone: boolean) => {
                      const colorCls = isDone
                        ? 'bg-gradient-to-b from-emerald-600/90 to-emerald-700/95 border border-emerald-700/80 border-b-[3px] border-b-emerald-900/85 text-white shadow-[0_3px_8px_-2px_rgba(6,95,70,0.3),inset_0_1px_0_rgba(255,255,255,0.22)]'
                        : 'bg-gradient-to-b from-rose-400/90 to-rose-500/95 border border-rose-500/75 border-b-[3px] border-b-rose-700/80 text-white shadow-[0_3px_8px_-2px_rgba(190,18,60,0.22),inset_0_1px_0_rgba(255,255,255,0.25)]';
                      const hoverCls = onUpdateTracking
                        ? isDone
                          ? 'cursor-pointer hover:-translate-y-0.5 hover:from-emerald-600 hover:to-emerald-700 hover:shadow-[0_6px_12px_-3px_rgba(6,95,70,0.35),inset_0_1px_0_rgba(255,255,255,0.28)] active:translate-y-0'
                          : 'cursor-pointer hover:-translate-y-0.5 hover:from-rose-400 hover:to-rose-500 hover:shadow-[0_6px_12px_-3px_rgba(190,18,60,0.28),inset_0_1px_0_rgba(255,255,255,0.3)] active:translate-y-0'
                        : 'cursor-default';
                      return `text-left px-2.5 py-1.5 rounded-xl transition-all duration-150 flex items-start justify-between gap-1.5 ${colorCls} ${hoverCls}`;
                    };

                    return (
                      <div className="pt-2 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-1.5">
                        {/* 1. Mahsulot kelganligi holati */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTracking &&
                            handleOpenTracking(contract, 'arrival')
                          }
                          title={
                            onUpdateTracking
                              ? "Mahsulot kelganligi holati va sanasini tahrirlash"
                              : "Faqat admin tahrirlay oladi"
                          }
                          className={getTrackingBtnClass(Boolean(contract.productArrived))}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono uppercase tracking-wide text-white/85 flex items-center gap-1">
                              <Package className="w-3.5 h-3.5 shrink-0 text-white" />
                              <span>Mahsulot holati</span>
                            </span>
                            <span className="mt-0.5 block font-semibold text-xs sm:text-sm leading-tight truncate text-white">
                              {contract.productArrived ? (
                                <>
                                  Kelgan
                                  {arrivedDateLabel ? ` • ${arrivedDateLabel}` : ''}
                                </>
                              ) : (
                                <>Kelmagan</>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-white/80 shrink-0 mt-0.5" />
                          )}
                        </button>

                        {/* 2. Mahsulot ID raqami */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTracking &&
                            handleOpenTracking(contract, 'productId')
                          }
                          title={
                            onUpdateTracking
                              ? "Mahsulot ID raqamini kiritish"
                              : "Faqat admin tahrirlay oladi"
                          }
                          className={getTrackingBtnClass(Boolean(contract.productId?.trim()))}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono uppercase tracking-wide text-white/85 flex items-center gap-1">
                              <Hash className="w-3.5 h-3.5 shrink-0 text-white" />
                              <span>Mahsulot ID</span>
                            </span>
                            <span className="mt-0.5 block font-mono font-bold text-xs sm:text-sm truncate text-white">
                              {contract.productId?.trim() ? (
                                contract.productId
                              ) : (
                                <span className="font-sans font-semibold text-white">
                                  Kiritilmagan
                                </span>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-white/80 shrink-0 mt-0.5" />
                          )}
                        </button>

                        {/* 3. Analitik list raqamlari */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTracking &&
                            handleOpenTracking(contract, 'analyticNumbers')
                          }
                          title={
                            onUpdateTracking
                              ? "Analitik list raqamlarini kiritish"
                              : "Faqat admin tahrirlay oladi"
                          }
                          className={getTrackingBtnClass(analyticTags.length > 0)}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="text-[11px] font-mono uppercase tracking-wide text-white/85 flex items-center gap-1">
                              <ClipboardList className="w-3.5 h-3.5 shrink-0 text-white" />
                              <span>Analitik list №</span>
                            </span>
                            {analyticTags.length > 0 ? (
                              <span className="mt-1 flex flex-wrap gap-1">
                                {analyticTags.map((num) => (
                                  <span
                                    key={num}
                                    className="px-2 py-0.5 rounded bg-white/20 border border-white/30 font-mono font-bold text-xs text-white"
                                  >
                                    {num}
                                  </span>
                                ))}
                              </span>
                            ) : (
                              <span className="mt-0.5 block font-semibold text-xs sm:text-sm text-white">
                                Kiritilmagan
                              </span>
                            )}
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-white/80 shrink-0 mt-0.5" />
                          )}
                        </button>

                        {/* 4. Analitik list olingan sanasi */}
                        <button
                          type="button"
                          onClick={() =>
                            onUpdateTracking &&
                            handleOpenTracking(contract, 'analyticDate')
                          }
                          title={
                            onUpdateTracking
                              ? "Analitik list olingan sanasini kiritish"
                              : "Faqat admin tahrirlay oladi"
                          }
                          className={getTrackingBtnClass(Boolean(analyticDateLabel))}
                        >
                          <div className="min-w-0">
                            <span className="text-[11px] font-mono uppercase tracking-wide text-white/85 flex items-center gap-1">
                              <Calendar className="w-3.5 h-3.5 shrink-0 text-white" />
                              <span>Analitik list sanasi</span>
                            </span>
                            <span className="mt-0.5 block font-mono font-bold text-xs sm:text-sm truncate text-white">
                              {analyticDateLabel ? (
                                analyticDateLabel
                              ) : (
                                <span className="font-sans font-semibold text-white">
                                  Kiritilmagan
                                </span>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-white/80 shrink-0 mt-0.5" />
                          )}
                        </button>
                      </div>
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {modalMode && formData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div
                  className={`p-2 rounded-xl text-white ${
                    modalMode === 'create' ? 'bg-[#108A54]' : 'bg-[#0F2942]'
                  }`}
                >
                  {modalMode === 'create' ? (
                    <Plus className="w-4 h-4" />
                  ) : (
                    <Pencil className="w-4 h-4" />
                  )}
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#0F2942]">
                    {modalMode === 'create'
                      ? 'Yangi Shartnoma Yaratish'
                      : 'Shartnomani Tahrirlash'}
                  </h3>
                  <p className="text-xs font-mono text-slate-500">
                    {formData.number}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleCloseModal}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitForm}
              className="p-5 sm:p-6 space-y-4 overflow-y-auto"
            >
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {formError}
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shartnoma Raqami
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.number}
                    onChange={(e) =>
                      setFormData({ ...formData, number: e.target.value })
                    }
                    placeholder="Masalan: Shartnoma-IFB №26-134"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shartnoma Muddati
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.period}
                    onChange={(e) =>
                      setFormData({ ...formData, period: e.target.value })
                    }
                    placeholder="Masalan: 12.01.2026-30.12.2026"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Mavzusi
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.subject}
                  onChange={(e) =>
                    setFormData({ ...formData, subject: e.target.value })
                  }
                  placeholder="Shartnoma mavzusi va tadqiqot maqsadi..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Shartnoma Mablag&apos;i (so&apos;m)
                  </label>
                  <input
                    type="text"
                    value={formData.amount}
                    onChange={(e) =>
                      setFormData({ ...formData, amount: e.target.value })
                    }
                    placeholder="Masalan: 8 500 000"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Holati (Status)
                  </label>
                  <select
                    value={formData.status}
                    disabled={!canChangeStatus}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as ContractStatus,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    <option value="hali_boshlanmagan">Hali boshlanmagan</option>
                    <option value="jarayonda">Jarayonda</option>
                    <option value="tugallangan">Tugallangan</option>
                  </select>
                  {!canChangeStatus && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Holatni faqat Avez Sharipov o&apos;zgartira oladi.
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Buyurtmachi
                  </label>
                  <input
                    type="text"
                    value={formData.client}
                    onChange={(e) =>
                      setFormData({ ...formData, client: e.target.value })
                    }
                    placeholder="Masalan: K.T.Zuparova"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Telefon Raqami
                  </label>
                  <input
                    type="text"
                    value={formData.phone}
                    onChange={(e) =>
                      setFormData({ ...formData, phone: e.target.value })
                    }
                    placeholder="Masalan: 90) 996 60 30"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>
              </div>

              {/* Clickable Staff Picker for Performers */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-[#0F2942] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-[#108A54]" />
                    <span>Ijrochi xodimlarni tanlang</span>
                  </label>
                  <span className="text-[11px] text-slate-500">
                    Tanlangan xodim kabinetida darhol ko&apos;rinadi
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {CABINET_STAFF_OPTIONS.map((staffOption) => {
                    const selected = matchesStaffPerformer(
                      formData.performers,
                      staffOption.id
                    );
                    return (
                      <button
                        key={staffOption.id}
                        type="button"
                        onClick={() => handleTogglePerformer(staffOption.id)}
                        title={`${staffOption.displayName} (${staffOption.roleLabel})`}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
                          selected
                            ? 'bg-[#0F2942] text-white border-[#0F2942] shadow-2xs'
                            : 'bg-white text-slate-700 border-slate-200 hover:border-[#0F2942]/50 hover:text-[#0F2942]'
                        }`}
                      >
                        <span
                          className={`w-3.5 h-3.5 rounded flex items-center justify-center border ${
                            selected
                              ? 'bg-[#108A54] border-[#108A54] text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {selected && <Check className="w-2.5 h-2.5" />}
                        </span>
                        <span>{staffOption.contractName}</span>
                      </button>
                    );
                  })}
                </div>

                <div>
                  <label className="block text-[11px] font-medium text-slate-500 mb-1">
                    Ijrochilari (avtomatik shakllanadi, qo&apos;shimcha ism ham yozish mumkin)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.performers}
                    onChange={(e) =>
                      setFormData({ ...formData, performers: e.target.value })
                    }
                    placeholder="Yuqoridan xodimlarni tanlang..."
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                <p className="text-xs font-semibold text-[#0F2942]">
                  Mahsulot va analitik list ma&apos;lumotlari
                </p>
                <ContractTrackingFieldsEditor
                  value={{
                    productArrived: Boolean(formData.productArrived),
                    productArrivedDate: formData.productArrivedDate ?? '',
                    productId: formData.productId ?? '',
                    analyticListNumbers: formData.analyticListNumbers ?? '',
                    analyticListDate: formData.analyticListDate ?? '',
                  }}
                  onChange={(next) =>
                    setFormData({
                      ...formData,
                      productArrived: next.productArrived,
                      productArrivedDate: next.productArrivedDate,
                      productId: next.productId,
                      analyticListNumbers: next.analyticListNumbers,
                      analyticListDate: next.analyticListDate,
                    })
                  }
                  analyticDraft={modalAnalyticDraft}
                  onAnalyticDraftChange={setModalAnalyticDraft}
                  onAddAnalyticTag={handleAddAnalyticTagToModal}
                  onRemoveAnalyticTag={handleRemoveAnalyticTagFromModal}
                />
              </div>

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Bekor qilish
                </button>

                <button
                  type="submit"
                  disabled={savingBusy}
                  className={`px-5 py-2 rounded-xl text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 ${
                    modalMode === 'create'
                      ? 'bg-[#108A54] hover:bg-[#0d6e43]'
                      : 'bg-[#0F2942] hover:bg-[#163B5F]'
                  }`}
                >
                  {savingBusy
                    ? 'Saqlanmoqda...'
                    : modalMode === 'create'
                    ? 'Shartnomani Saqlash'
                    : "O'zgarishlarni Saqlash"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Quick-Edit Tracking Modal (Mahsulot holati, ID, Analitik list raqamlari & sanasi) */}
      {trackingContract && trackingForm && onUpdateTracking && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col my-auto max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#0F2942] truncate">
                  Mahsulot va analitik list ma&apos;lumotlari
                </h3>
                <p className="text-xs font-mono text-slate-500 truncate">
                  № {trackingContract.tr} • {trackingContract.number}
                </p>
              </div>
              <button
                type="button"
                onClick={handleCloseTracking}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={handleSubmitTracking}
              className="p-4 sm:p-5 space-y-4 overflow-y-auto"
            >
              {trackingError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                  {trackingError}
                </div>
              )}

              <ContractTrackingFieldsEditor
                value={trackingForm}
                onChange={setTrackingForm}
                analyticDraft={analyticDraft}
                onAnalyticDraftChange={setAnalyticDraft}
                onAddAnalyticTag={handleAddAnalyticTagToTracking}
                onRemoveAnalyticTag={handleRemoveAnalyticTagFromTracking}
                highlightedField={trackingField}
              />

              <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={handleCloseTracking}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={savingTracking}
                  className="px-5 py-2 rounded-xl bg-[#108A54] hover:bg-[#0d6e43] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {savingTracking ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Payment Amount Modal (Auto % & Debt) */}
      {paymentContract && onUpdateTracking && (() => {
        const totalAmount = parseContractTotalAmount(paymentContract);
        const numericInput = Math.max(0, Number(String(paymentInput).replace(/[^\d.]/g, '')) || 0);
        const computedPct =
          totalAmount > 0
            ? Math.min(100, Math.max(0, Math.round((numericInput / totalAmount) * 100)))
            : Math.min(100, Math.max(0, Math.round(numericInput)));
        const debtAmount = totalAmount > 0 ? Math.max(0, totalAmount - numericInput) : 0;
        const preview = getPaymentColorStyle(computedPct);

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-slate-900/60 backdrop-blur-sm">
            <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50">
                <div className="min-w-0">
                  <h3 className="text-base font-bold text-[#0F2942] truncate">
                    To&apos;lov holati
                  </h3>
                  <p className="text-xs font-mono text-slate-500 truncate">
                    № {paymentContract.tr} • {paymentContract.number}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleClosePayment}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer shrink-0"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleSubmitPayment} className="p-4 sm:p-5 space-y-4">
                {paymentError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                    {paymentError}
                  </div>
                )}

                {totalAmount > 0 && (
                  <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Shartnoma summasi:</span>
                    <span className="font-mono font-bold text-[#0F2942]">
                      {formatSum(totalAmount)}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {totalAmount > 0
                      ? "To'langan summa (so'm)"
                      : "To'langan qism (0% — 100%)"}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={totalAmount > 0 ? totalAmount : 100}
                    required
                    value={paymentInput}
                    onChange={(e) => setPaymentInput(e.target.value)}
                    className="w-full px-3 py-2 text-sm font-mono font-bold border border-slate-300 rounded-xl focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54] focus:outline-none"
                  />
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  {[0, 25, 50, 75, 100].map((preset) => {
                    const targetVal =
                      totalAmount > 0 ? Math.round((totalAmount * preset) / 100) : preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setPaymentInput(String(targetVal))}
                        className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors cursor-pointer ${
                          computedPct === preset
                            ? 'bg-[#0F2942] text-white border-[#0F2942]'
                            : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {preset}%
                      </button>
                    );
                  })}
                </div>

                <div
                  className="p-3 rounded-xl border text-white space-y-1.5"
                  style={{
                    background: preview.gradient,
                    borderColor: preview.borderColor,
                    boxShadow: preview.shadow,
                  }}
                >
                  <div className="flex items-center justify-between text-xs font-mono font-bold">
                    <span>To&apos;lov foizi:</span>
                    <span>{preview.pct}%</span>
                  </div>
                  <div className="w-full h-2 bg-black/25 rounded-full overflow-hidden p-[1px]">
                    <div
                      className="h-full rounded-full transition-all duration-200"
                      style={{
                        width: `${preview.pct}%`,
                        background: preview.barColor,
                      }}
                    />
                  </div>
                  {totalAmount > 0 && (
                    <div className="flex items-center justify-between text-[11px] font-mono pt-1">
                      <span>Qolgan qarzdorlik:</span>
                      <span className="font-bold">
                        {debtAmount > 0 ? formatSum(debtAmount) : "0 so'm (To'liq)"}
                      </span>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-slate-200 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={handleClosePayment}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                  >
                    Bekor qilish
                  </button>
                  <button
                    type="submit"
                    disabled={savingPayment}
                    className="px-5 py-2 rounded-xl bg-[#108A54] hover:bg-[#0d6e43] text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50"
                  >
                    {savingPayment ? 'Saqlanmoqda...' : 'Saqlash'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        );
      })()}

      {/* Delete Confirmation Modal */}
      {deletingContract && onDeleteContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-red-50 text-red-600">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-[#0F2942]">
                  Shartnomani o&apos;chirish
                </h3>
                <p className="text-xs font-mono text-slate-500">
                  {deletingContract.number}
                </p>
              </div>
            </div>

            <p className="text-sm text-slate-600 leading-relaxed">
              &ldquo;{deletingContract.subject}&rdquo; shartnomasini o&apos;chirishni
              tasdiqlaysizmi? Bu amalni ortga qaytarib bo&apos;lmaydi.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDeletingContract(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                disabled={deletingBusy}
                onClick={async () => {
                  setDeletingBusy(true);
                  try {
                    await onDeleteContract(deletingContract.id);
                    setDeletingContract(null);
                    showNotice("Shartnoma o'chirildi!", 3000);
                  } catch (err: any) {
                    setDeletingContract(null);
                    showNotice(
                      err?.message || "O'chirishda xatolik yuz berdi.",
                      3500
                    );
                  } finally {
                    setDeletingBusy(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {deletingBusy ? "O'chirilmoqda..." : "Ha, o'chirish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
