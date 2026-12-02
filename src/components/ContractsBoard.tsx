'use client';

import React, { useMemo, useState } from 'react';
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
    card: 'bg-yellow-200/90 backdrop-blur-md border-yellow-400 hover:border-yellow-500 shadow-sm',
    headerBorder: 'border-yellow-400/70',
    innerBox: 'bg-yellow-300/45 backdrop-blur-sm border-yellow-400/80',
    select: 'bg-yellow-300 text-yellow-950 border-yellow-500 focus:ring-yellow-400',
    tag: 'bg-yellow-300 text-yellow-950 border-yellow-500/80',
  },
  jarayonda: {
    card: 'bg-blue-200/90 backdrop-blur-md border-blue-400 hover:border-blue-500 shadow-sm',
    headerBorder: 'border-blue-400/70',
    innerBox: 'bg-blue-300/45 backdrop-blur-sm border-blue-400/80',
    select: 'bg-blue-300 text-blue-950 border-blue-500 focus:ring-blue-400',
    tag: 'bg-blue-300 text-blue-950 border-blue-500/80',
  },
  tugallangan: {
    card: 'bg-green-200/90 backdrop-blur-md border-green-400 hover:border-green-500 shadow-sm',
    headerBorder: 'border-green-400/70',
    innerBox: 'bg-green-300/45 backdrop-blur-sm border-green-400/80',
    select: 'bg-green-300 text-green-950 border-green-500 focus:ring-green-400',
    tag: 'bg-green-300 text-green-950 border-green-500/80',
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
  emptyMessage = "Qidiruv bo'yicha hech qanday shartnoma topilmadi.",
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc');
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

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase().trim();

      return (
        c.number.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.client.toLowerCase().includes(q)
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
  }, [contracts, statusFilter, searchQuery, sortOrder]);

  const stats = useMemo(() => {
    const total = contracts.length;
    const inProgress = contracts.filter((c) => c.status === 'jarayonda').length;
    const completed = contracts.filter((c) => c.status === 'tugallangan').length;
    const pending = contracts.filter((c) => c.status === 'hali_boshlanmagan').length;
    return { total, inProgress, completed, pending };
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
      <div className="bg-white rounded-2xl border border-[#DDE2EF] p-4 sm:p-5 mb-6 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <button
            onClick={() => setStatusFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
              statusFilter === 'all'
                ? 'bg-[#0F2942] text-white shadow-xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Barchasi ({stats.total})
          </button>

          <button
            onClick={() => setStatusFilter('jarayonda')}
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
            onClick={() => setStatusFilter('hali_boshlanmagan')}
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
            onClick={() => setStatusFilter('tugallangan')}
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

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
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
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-[#0F2942] shadow-xs transition-all cursor-pointer self-start sm:self-auto"
            title="Shartnoma raqami bo'yicha tartiblash"
          >
            <ArrowUpDown className="w-3.5 h-3.5 text-[#108A54]" />
            <span>Tartiblash</span>
          </button>

          <div className="relative w-full sm:w-60">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="IFB raqami, tajriba nomi yoki buyurtmachi..."
              className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#108A54]/20 focus:border-[#108A54]"
            />
          </div>

          {onCreateContract && (
            <button
              type="button"
              onClick={handleOpenCreate}
              className="inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
              title="Yangi shartnoma yaratish"
            >
              <Plus className="w-4 h-4" />
              <span>Yangi shartnoma yaratish</span>
            </button>
          )}
        </div>
      </div>

      {/* Contracts List */}
      {filteredContracts.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#DDE2EF] p-12 text-center text-slate-500">
          <p className="text-sm">{emptyMessage}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredContracts.map((contract) => {
            const statusStyles = GLASS_CONTRACT_STATUS_STYLES[contract.status];

            return (
              <div
                key={contract.id}
                className={`rounded-xl border p-3.5 sm:p-4 transition-all flex flex-col justify-between gap-2.5 ${statusStyles.card}`}
              >
                <div
                  className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2 ${statusStyles.headerBorder}`}
                >
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold border ${statusStyles.tag}`}
                    >
                      № {contract.tr}
                    </span>
                    <span className="font-mono text-xs sm:text-sm font-bold text-[#0F2942]">
                      {contract.number}
                    </span>
                    <span className="text-xs text-slate-700 font-mono flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-600" />
                      {contract.period}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-700">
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
                  <h3 className="text-sm sm:text-base font-bold text-[#0F2942] leading-snug font-display">
                    {contract.subject}
                  </h3>
                </div>

                <div
                  className={`p-2.5 sm:p-3 rounded-lg border ${statusStyles.innerBox} text-xs font-body space-y-2`}
                >
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    <div>
                      <span className="text-[10px] font-mono text-slate-700 uppercase block mb-0.5">
                        Shartnoma mablag&apos;i:
                      </span>
                      <span className="font-bold text-[#0B663E] font-mono text-xs sm:text-sm">
                        {contract.amount}
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono text-slate-700 uppercase block mb-0.5">
                        Buyurtmachi:
                      </span>
                      <span className="font-semibold text-slate-900 flex items-center gap-1 text-xs">
                        <User className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <span>{contract.client || '—'}</span>
                      </span>
                    </div>

                    <div>
                      <span className="text-[10px] font-mono text-slate-700 uppercase block mb-0.5">
                        Telefon raqami:
                      </span>
                      <span className="font-semibold text-slate-800 font-mono text-xs flex items-center gap-1">
                        {contract.phone ? (
                          <>
                            <Phone className="w-3 h-3 text-slate-600 shrink-0" />
                            <span>{contract.phone}</span>
                          </>
                        ) : (
                          <span className="text-slate-500">—</span>
                        )}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-black/10">
                    <span className="text-[10px] font-mono text-slate-700 uppercase font-semibold mr-1.5 inline-block">
                      Ijrochilari:
                    </span>
                    <span className="text-slate-900 font-medium text-xs leading-relaxed">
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
                    const interactiveBtnCls = onUpdateTracking
                      ? 'cursor-pointer hover:bg-white/95 hover:shadow-xs'
                      : 'cursor-default';

                    return (
                      <div className="pt-2.5 border-t border-black/10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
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
                          className={`text-left px-2.5 py-2 rounded-lg border transition-all flex items-start justify-between gap-1.5 ${
                            contract.productArrived
                              ? 'bg-emerald-50/90 border-emerald-500/50 text-emerald-950'
                              : 'bg-white/75 border-black/15 text-slate-800'
                          } ${interactiveBtnCls}`}
                        >
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono uppercase tracking-wide text-slate-600 flex items-center gap-1">
                              <Package className="w-3 h-3 shrink-0 text-[#0F2942]" />
                              <span>Mahsulot holati</span>
                            </span>
                            <span className="mt-0.5 block font-semibold text-[11px] leading-tight truncate">
                              {contract.productArrived ? (
                                <span className="text-emerald-800">
                                  Kelgan
                                  {arrivedDateLabel ? ` • ${arrivedDateLabel}` : ''}
                                </span>
                              ) : (
                                <span className="text-amber-800">Kelmagan</span>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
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
                          className={`text-left px-2.5 py-2 rounded-lg border bg-white/75 border-black/15 text-[#0F2942] transition-all flex items-start justify-between gap-1.5 ${interactiveBtnCls}`}
                        >
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono uppercase tracking-wide text-slate-600 flex items-center gap-1">
                              <Hash className="w-3 h-3 shrink-0 text-[#0F2942]" />
                              <span>Mahsulot ID</span>
                            </span>
                            <span className="mt-0.5 block font-mono font-bold text-[11px] truncate">
                              {contract.productId?.trim() ? (
                                contract.productId
                              ) : (
                                <span className="font-sans font-medium text-slate-500">
                                  Kiritilmagan
                                </span>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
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
                          className={`text-left px-2.5 py-2 rounded-lg border bg-white/75 border-black/15 text-[#0F2942] transition-all flex items-start justify-between gap-1.5 ${interactiveBtnCls}`}
                        >
                          <div className="min-w-0 flex-1">
                            <span className="text-[9px] font-mono uppercase tracking-wide text-slate-600 flex items-center gap-1">
                              <ClipboardList className="w-3 h-3 shrink-0 text-[#0F2942]" />
                              <span>Analitik list №</span>
                            </span>
                            {analyticTags.length > 0 ? (
                              <span className="mt-0.5 flex flex-wrap gap-1">
                                {analyticTags.map((num) => (
                                  <span
                                    key={num}
                                    className="px-1.5 py-0.5 rounded bg-[#0F2942]/10 border border-[#0F2942]/20 font-mono font-bold text-[10px] text-[#0F2942]"
                                  >
                                    {num}
                                  </span>
                                ))}
                              </span>
                            ) : (
                              <span className="mt-0.5 block font-medium text-[11px] text-slate-500">
                                Kiritilmagan
                              </span>
                            )}
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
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
                          className={`text-left px-2.5 py-2 rounded-lg border bg-white/75 border-black/15 text-[#0F2942] transition-all flex items-start justify-between gap-1.5 ${interactiveBtnCls}`}
                        >
                          <div className="min-w-0">
                            <span className="text-[9px] font-mono uppercase tracking-wide text-slate-600 flex items-center gap-1">
                              <Calendar className="w-3 h-3 shrink-0 text-[#0F2942]" />
                              <span>Analitik list sanasi</span>
                            </span>
                            <span className="mt-0.5 block font-mono font-bold text-[11px] truncate">
                              {analyticDateLabel ? (
                                analyticDateLabel
                              ) : (
                                <span className="font-sans font-medium text-slate-500">
                                  Kiritilmagan
                                </span>
                              )}
                            </span>
                          </div>
                          {onUpdateTracking && (
                            <Pencil className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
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
