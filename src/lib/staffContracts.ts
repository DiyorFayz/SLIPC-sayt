import {
  ContractStatus,
  INITIAL_LAB_CONTRACTS,
  LabContract,
} from '@/data/contractsData';
import { STAFF_MEMBERS } from '@/data/staffData';
import { supabase } from '@/lib/supabase';
import { StaffMember } from '@/types/laboratory';

export const LOCAL_STORAGE_CONTRACTS_KEY = 'slipc_staff_lab_contracts_v1';
export const CABINET_BROADCAST_CHANNEL = 'slipc_cabinet_contracts_sync_v1';
export const CABINET_REALTIME_CHANNEL = 'slipc-cabinet-contracts-live';

export interface StaffPerformerOption {
  id: string;
  contractName: string;
  displayName: string;
  roleLabel: string;
}

export const CABINET_STAFF_OPTIONS: StaffPerformerOption[] = [
  {
    id: 'sharipov',
    contractName: 'Sharipov A.T.',
    displayName: 'Professor Avez Sharipov, DSc',
    roleLabel: 'Mudir',
  },
  {
    id: 'tulyaganov',
    contractName: 'Tulyaganov B.S.',
    displayName: 'Tulyaganov Bobir Sobirovich, PhD',
    roleLabel: 'Katta ilmiy xodim',
  },
  {
    id: 'gulyamov',
    contractName: 'Gulyamov Sh.Sh.',
    displayName: "Gulyamov Shohid Sharofutdin o'g'li, PhD",
    roleLabel: 'Katta ilmiy xodim',
  },
  {
    id: 'zakirova',
    contractName: 'Zakirova R.Yu.',
    displayName: 'Zakirova Ruxsona Yunusovna, PhD',
    roleLabel: 'Katta ilmiy xodim',
  },
  {
    id: 'fayzullayev',
    contractName: 'Fayzullayev D.T.',
    displayName: 'Fayzullayev D.T.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'sulaymonova',
    contractName: 'Sulaymonova N.J.',
    displayName: 'Sulaymonova N.J.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'xayitboyeva',
    contractName: 'Xayitboyeva Sh.X.',
    displayName: 'Xayitboyeva Sh.X.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'xolboyeva',
    contractName: "Xolboyeva M.O'.",
    displayName: "Xolboyeva M.O’.",
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'yusupova',
    contractName: 'Yusupova N.M.',
    displayName: 'Yusupova N.M.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'abdumajidova',
    contractName: 'Abdumajidova D.A.',
    displayName: 'Abdumajidova D.A.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'abdushukurova',
    contractName: 'Abdushukurova D.A.',
    displayName: 'Abdushukurova D.A.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'zoitova',
    contractName: 'Zoitova Z.T.',
    displayName: 'Zoidova Z.T.',
    roleLabel: 'Kichik ilmiy xodim',
  },
  {
    id: 'mamadaliyeva',
    contractName: 'Mamadaliyeva K.R.',
    displayName: 'Mamadaliyeva K.R.',
    roleLabel: 'Laborant',
  },
  {
    id: 'mamajonova',
    contractName: 'Mamajonova M.N.',
    displayName: 'Mamajonova M.N.',
    roleLabel: 'Sifat tizimi nazoratchisi',
  },
];

export const CONTRACT_STATUS_LABELS: Record<ContractStatus, string> = {
  hali_boshlanmagan: 'Hali boshlanmagan',
  jarayonda: 'Jarayonda',
  tugallangan: 'Tugallangan',
};

function normalizePerformerText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[’‘`ʻʼ]/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

const STAFF_PERFORMER_MATCHERS: Record<string, RegExp[]> = {
  sharipov: [
    /(?<![a-z])sharipov(?:\s+a(?:\.?\s*t)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])a\.?\s*t\.?\s*sharipov(?![a-z])/i,
    /(?<![a-z])avez\s+sharipov(?![a-z])/i,
  ],
  tulyaganov: [
    /(?<![a-z])tulyaganov\s+b(?:\.?\s*s)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])b\.?\s*s\.?\s*tulyaganov(?![a-z])/i,
    /(?<![a-z])tulyaganov\s+bobir(?![a-z])/i,
  ],
  gulyamov: [
    /(?<![a-z])gulyamov(?:\s+sh(?:\.?\s*sh)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])sh\.?\s*sh\.?\s*gulyamov(?![a-z])/i,
    /(?<![a-z])gulyamov\s+shohid(?![a-z])/i,
  ],
  zakirova: [
    /(?<![a-z])zakirova\s+r(?:\.?\s*yu)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])r\.?\s*yu\.?\s*zakirova(?![a-z])/i,
    /(?<![a-z])zakirova\s+ruxsona(?![a-z])/i,
  ],
  fayzullayev: [
    /(?<![a-z])fayzullayev(?:\s+d(?:\.?\s*t)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])d\.?\s*t\.?\s*fayzullayev(?![a-z])/i,
  ],
  sulaymonova: [
    /(?<![a-z])sulaymonova(?:\s+n(?:\.?\s*j)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])n\.?\s*j\.?\s*sulaymonova(?![a-z])/i,
  ],
  xayitboyeva: [
    /(?<![a-z])xayitboyeva(?:\s+sh(?:\.?\s*x)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])sh\.?\s*x\.?\s*xayitboyeva(?![a-z])/i,
  ],
  xolboyeva: [
    /(?<![a-z])xolboyeva(?:\s+m(?:\.?\s*o'?)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])m\.?\s*o'?\.?\s*xolboyeva(?![a-z])/i,
  ],
  yusupova: [
    /(?<![a-z])yusupova(?:\s+n(?:\.?\s*m)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])n\.?\s*m\.?\s*yusupova(?![a-z])/i,
  ],
  abdumajidova: [
    /(?<![a-z])abdumajidova(?:\s+d(?:\.?\s*a)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])d\.?\s*a\.?\s*abdumajidova(?![a-z])/i,
  ],
  abdushukurova: [
    /(?<![a-z])abdushukurova(?:\s+d(?:\.?\s*a)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])d\.?\s*a\.?\s*abdushukurova(?![a-z])/i,
  ],
  zoitova: [
    /(?<![a-z])zoi[td]ova(?:\s+z(?:\.?\s*t)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])z\.?\s*t\.?\s*zoi[td]ova(?![a-z])/i,
  ],
  mamadaliyeva: [
    /(?<![a-z])mamadaliyeva(?:\s+k(?:\.?\s*r)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])k\.?\s*r\.?\s*mamadaliyeva(?![a-z])/i,
    /(?<![a-z])komila(?![a-z])/i,
  ],
  mamajonova: [
    /(?<![a-z])mamajonova(?:\s+m(?:\.?\s*n)?)?(?:\.|(?![a-z]))/i,
    /(?<![a-z])m\.?\s*n\.?\s*mamajonova(?![a-z])/i,
  ],
};

/**
 * Checks whether a contract's `performers` string includes the given staff member.
 */
export function matchesStaffPerformer(performers: string, staffId: string): boolean {
  const matchers = STAFF_PERFORMER_MATCHERS[staffId];
  if (!matchers || !performers) return false;
  const normalized = normalizePerformerText(performers);
  return matchers.some((regex) => regex.test(normalized));
}

/**
 * Returns only the contracts assigned to the specified staff member.
 */
export function filterContractsForStaff(
  contracts: LabContract[],
  staffId: string
): LabContract[] {
  // Professor Avez Sharipov va Gulyamov Shohid barcha shartnomalarni ko'rishi kerak
  if (staffId === 'sharipov' || staffId === 'gulyamov') {
    return contracts;
  }
  return contracts.filter((contract) =>
    matchesStaffPerformer(contract.performers, staffId)
  );
}

/**
 * Toggles a staff member's canonical performer name inside a comma-separated `performers` string.
 */
export function toggleStaffInPerformers(
  performers: string,
  staffId: string
): string {
  const option = CABINET_STAFF_OPTIONS.find((item) => item.id === staffId);
  if (!option) return performers;

  const isSelected = matchesStaffPerformer(performers, staffId);
  if (isSelected) {
    const matchers = STAFF_PERFORMER_MATCHERS[staffId] || [];
    const tokens = performers
      .split(',')
      .map((part) => part.trim())
      .filter(Boolean)
      .filter((part) => {
        const normalized = normalizePerformerText(part);
        return !matchers.some((regex) => regex.test(normalized));
      });
    let next = tokens.join(', ');
    if (matchesStaffPerformer(next, staffId)) {
      for (const regex of matchers) {
        const flags = regex.flags.includes('g') ? regex.flags : `${regex.flags}g`;
        next = next.replace(new RegExp(regex.source, flags), '');
      }
      next = next
        .replace(/\s*,\s*,+/g, ', ')
        .replace(/^\s*,\s*|\s*,\s*$/g, '')
        .replace(/\s{2,}/g, ' ')
        .trim();
    }
    return next;
  }

  const trimmed = performers.trim().replace(/,+$/, '').trim();
  return trimmed ? `${trimmed}, ${option.contractName}` : option.contractName;
}

/**
 * Looks up a staff member eligible for an individual cabinet page by slug/id.
 */
export function getCabinetStaffById(id: string): StaffMember | undefined {
  return STAFF_MEMBERS.find((member) => member.id === id && member.hasCabinet);
}

export function loadStoredContracts(): LabContract[] {
  if (typeof window !== 'undefined') {
    const cached = localStorage.getItem(LOCAL_STORAGE_CONTRACTS_KEY);
    if (cached) {
      try {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      } catch {
        // Fallback to initial contracts if cached JSON is corrupted
      }
    }
  }
  return INITIAL_LAB_CONTRACTS;
}

export function saveStoredContracts(contracts: LabContract[]): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem(LOCAL_STORAGE_CONTRACTS_KEY, JSON.stringify(contracts));
  }
}

export const LAB_CONTRACTS_TABLE = 'lab_contracts';

function normalizeLabStatus(raw: unknown): ContractStatus {
  if (raw === 'hali_boshlanmagan' || raw === 'jarayonda' || raw === 'tugallangan') {
    return raw;
  }
  return 'jarayonda';
}

export interface ContractTrackingPatch {
  productArrived: boolean;
  productArrivedDate: string;
  productId: string;
  analyticListNumbers: string;
  analyticListDate: string;
  paymentPercent?: number;
  paidAmount?: number;
}

function isMissingColumnError(message?: string | null): boolean {
  const lower = (message || '').toLowerCase();
  return (
    lower.includes('column') &&
    (lower.includes('schema cache') ||
      lower.includes('does not exist') ||
      lower.includes('could not find'))
  );
}

export function mapDbRowToLabContract(
  row: Record<string, unknown>
): LabContract {
  return {
    id: String(row.id ?? ''),
    tr: Number(row.tr ?? 0),
    number: String(row.number ?? ''),
    period: String(row.period ?? ''),
    amount: String(row.amount ?? '—'),
    rawAmount: String(row.raw_amount ?? row.rawAmount ?? ''),
    subject: String(row.subject ?? ''),
    performers: String(row.performers ?? ''),
    client: String(row.client ?? ''),
    phone: String(row.phone ?? ''),
    status: normalizeLabStatus(row.status),
    productArrived: Boolean(row.product_arrived ?? row.productArrived ?? false),
    productArrivedDate: String(
      row.product_arrived_date ?? row.productArrivedDate ?? ''
    ),
    productId: String(row.product_id ?? row.productId ?? ''),
    analyticListNumbers: String(
      row.analytic_list_numbers ?? row.analyticListNumbers ?? ''
    ),
    analyticListDate: String(
      row.analytic_list_date ?? row.analyticListDate ?? ''
    ),
    paymentPercent: Math.min(
      100,
      Math.max(0, Number(row.payment_percent ?? row.paymentPercent ?? 0) || 0)
    ),
    paidAmount: Math.max(0, Number(row.paid_amount ?? row.paidAmount ?? 0) || 0),
  };
}

export function mapLabContractToDbRow(
  contract: LabContract
): Record<string, unknown> {
  return {
    id: contract.id,
    tr: contract.tr,
    number: contract.number,
    period: contract.period,
    amount: contract.amount,
    raw_amount: contract.rawAmount,
    subject: contract.subject,
    performers: contract.performers,
    client: contract.client,
    phone: contract.phone,
    status: contract.status,
    product_arrived: Boolean(contract.productArrived),
    product_arrived_date: contract.productArrivedDate ?? '',
    product_id: contract.productId ?? '',
    analytic_list_numbers: contract.analyticListNumbers ?? '',
    analytic_list_date: contract.analyticListDate ?? '',
    updated_at: new Date().toISOString(),
  };
}

export async function fetchLabContractsFromSupabase(): Promise<LabContract[]> {
  const { data, error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .select('*')
    .order('tr', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  if (!data || data.length === 0) {
    const seedRows = INITIAL_LAB_CONTRACTS.map(mapLabContractToDbRow);
    const { data: seeded, error: seedError } = await supabase
      .from(LAB_CONTRACTS_TABLE)
      .upsert(seedRows, { onConflict: 'id', ignoreDuplicates: true })
      .select('*');

    if (seedError) {
      throw new Error(seedError.message);
    }

    return (seeded || INITIAL_LAB_CONTRACTS.map(mapLabContractToDbRow))
      .map((row) => mapDbRowToLabContract(row as Record<string, unknown>))
      .sort((a, b) => a.tr - b.tr);
  }

  return data.map((row) =>
    mapDbRowToLabContract(row as Record<string, unknown>)
  );
}

export async function createLabContractInSupabase(
  contract: LabContract
): Promise<LabContract> {
  const { data, error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .insert([mapLabContractToDbRow(contract)])
    .select('*')
    .single();

  if (error || !data) {
    if (isMissingColumnError(error?.message)) {
      throw new Error(
        "Supabase 'lab_contracts' jadvalida mahsulot va analitik list ustunlari yo'q. Supabase SQL Editor'da yangilangan supabase/lab_contracts.sql faylini 1 marta ishga tushiring."
      );
    }
    throw new Error(
      error?.message || "Shartnomani Supabase bazasiga saqlab bo'lmadi."
    );
  }

  return mapDbRowToLabContract(data as Record<string, unknown>);
}

export async function updateLabContractInSupabase(
  contract: LabContract
): Promise<LabContract> {
  const { data, error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .update(mapLabContractToDbRow(contract))
    .eq('id', contract.id)
    .select('*')
    .single();

  if (error || !data) {
    if (isMissingColumnError(error?.message)) {
      throw new Error(
        "Supabase 'lab_contracts' jadvalida mahsulot va analitik list ustunlari yo'q. Supabase SQL Editor'da yangilangan supabase/lab_contracts.sql faylini 1 marta ishga tushiring."
      );
    }
    throw new Error(
      error?.message || "Shartnomani Supabase bazasida yangilab bo'lmadi."
    );
  }

  return mapDbRowToLabContract(data as Record<string, unknown>);
}

export async function updateLabContractTrackingInSupabase(
  id: string,
  patch: ContractTrackingPatch
): Promise<LabContract> {
  const updatePayload: Record<string, unknown> = {
    product_arrived: patch.productArrived,
    product_arrived_date: patch.productArrived ? patch.productArrivedDate : '',
    product_id: patch.productId,
    analytic_list_numbers: patch.analyticListNumbers,
    analytic_list_date: patch.analyticListDate,
    updated_at: new Date().toISOString(),
  };
  if (typeof patch.paymentPercent === 'number') {
    updatePayload.payment_percent = Math.min(
      100,
      Math.max(0, Math.round(patch.paymentPercent))
    );
  }
  if (typeof patch.paidAmount === 'number') {
    updatePayload.paid_amount = Math.max(0, Math.round(patch.paidAmount));
  }

  const { data, error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .update(updatePayload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    if (isMissingColumnError(error?.message)) {
      throw new Error(
        "Supabase 'lab_contracts' jadvalida yangi ustunlar hali yaratilmagan. Supabase SQL Editor'da yangilangan supabase/lab_contracts.sql faylini 1 marta ishga tushiring."
      );
    }
    throw new Error(
      error?.message || "Ma'lumotlarni Supabase bazasida yangilab bo'lmadi."
    );
  }

  return mapDbRowToLabContract(data as Record<string, unknown>);
}

export async function updateLabContractStatusInSupabase(
  id: string,
  status: ContractStatus
): Promise<LabContract> {
  const { data, error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(
      error?.message || "Shartnoma holatini Supabase bazasida yangilab bo'lmadi."
    );
  }

  return mapDbRowToLabContract(data as Record<string, unknown>);
}

export async function deleteLabContractInSupabase(id: string): Promise<void> {
  const { error } = await supabase
    .from(LAB_CONTRACTS_TABLE)
    .delete()
    .eq('id', id);

  if (error) {
    throw new Error(
      error.message || "Shartnomani Supabase bazasidan o'chirib bo'lmadi."
    );
  }
}
