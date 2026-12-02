import { supabase } from '@/lib/supabase';

export type ProfileRole = 'admin' | 'worker';

export type ContractStatus = 'Yangi' | 'Jarayonda' | 'Yakunlangan';

export const CONTRACT_STATUS_OPTIONS: ContractStatus[] = [
  'Yangi',
  'Jarayonda',
  'Yakunlangan',
];

export interface UserProfile {
  id: string;
  role: ProfileRole;
  full_name: string;
}

/**
 * Only Avez Sharipov is permitted to change contract statuses.
 */
export function isAvezSharipov(
  fullName?: string | null,
  email?: string | null
): boolean {
  const name = (fullName || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const mail = (email || '').toLowerCase().trim();

  const nameMatches =
    (name.includes('avez') && name.includes('sharipov')) ||
    /(?<![a-z])sharipov\s+a\.?\s*t\.?(?![a-z])/i.test(name);

  const emailMatches =
    mail === 'a.sharipov@slipc-lab.uz' ||
    mail === 'sharipov.avez@gmail.com' ||
    mail === 'sharipov_a@pharmi.uz' ||
    (mail.includes('sharipov') && !mail.includes('mamasharipova'));

  return nameMatches || emailMatches;
}

/**
 * Checks whether the signed-in user belongs to Mamadaliyeva K.R. (Komila).
 */
export function isKomilaMamadaliyeva(
  fullName?: string | null,
  email?: string | null
): boolean {
  const name = (fullName || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const mail = (email || '').toLowerCase().trim();

  const nameMatches =
    name.includes('komila') ||
    name.includes('mamadaliyeva') ||
    /(?<![a-z])mamadaliyeva\s+k\.?\s*r\.?(?![a-z])/i.test(name);

  const emailMatches =
    mail.includes('komila') || mail.includes('mamadaliyeva');

  return nameMatches || emailMatches;
}

export interface ContractRecord {
  id: string;
  contract_number: string;
  title: string;
  client: string;
  deadline: string;
  status: ContractStatus;
  notes: string;
  assigned_to: string | null;
  created_at?: string;
}

export type ContractFormValues = Omit<ContractRecord, 'id' | 'created_at'>;

export interface ContractColumnMap {
  contract_number: string;
  title: string;
  client: string;
  deadline: string;
  status: string;
  notes: string;
  assigned_to: string;
}

export const DEFAULT_COLUMN_MAP: ContractColumnMap = {
  contract_number: 'contract_number',
  title: 'title',
  client: 'client',
  deadline: 'deadline',
  status: 'status',
  notes: 'notes',
  assigned_to: 'assigned_to',
};

function pickFirstKey(
  row: Record<string, unknown>,
  candidates: string[],
  fallback: string
): string {
  for (const key of candidates) {
    if (Object.prototype.hasOwnProperty.call(row, key)) {
      return key;
    }
  }
  return fallback;
}

export function detectContractColumnMap(
  rows: Record<string, unknown>[]
): ContractColumnMap {
  if (!rows.length) return { ...DEFAULT_COLUMN_MAP };
  const sample = rows[0];
  return {
    contract_number: pickFirstKey(
      sample,
      ['contract_number', 'number', 'raqam'],
      'contract_number'
    ),
    title: pickFirstKey(
      sample,
      ['title', 'name', 'subject', 'nomi'],
      'title'
    ),
    client: pickFirstKey(
      sample,
      ['client', 'customer', 'client_name', 'buyurtmachi'],
      'client'
    ),
    deadline: pickFirstKey(
      sample,
      ['deadline', 'period', 'due_date', 'muddat'],
      'deadline'
    ),
    status: pickFirstKey(sample, ['status', 'holat'], 'status'),
    notes: pickFirstKey(
      sample,
      ['notes', 'note', 'description', 'comment', 'izoh'],
      'notes'
    ),
    assigned_to: pickFirstKey(sample, ['assigned_to'], 'assigned_to'),
  };
}

export function normalizeContractStatus(raw: unknown): ContractStatus {
  if (typeof raw !== 'string') return 'Yangi';
  const normalized = raw.trim().toLowerCase();
  if (normalized === 'jarayonda' || normalized === 'in_progress') {
    return 'Jarayonda';
  }
  if (
    normalized === 'yakunlangan' ||
    normalized === 'tugallangan' ||
    normalized === 'completed'
  ) {
    return 'Yakunlangan';
  }
  return 'Yangi';
}

export function normalizeContractRow(
  row: Record<string, unknown>
): ContractRecord {
  const map = detectContractColumnMap([row]);
  return {
    id: String(row.id ?? ''),
    contract_number: String(row[map.contract_number] ?? ''),
    title: String(row[map.title] ?? ''),
    client: String(row[map.client] ?? ''),
    deadline: String(row[map.deadline] ?? ''),
    status: normalizeContractStatus(row[map.status]),
    notes: String(row[map.notes] ?? ''),
    assigned_to: row[map.assigned_to] ? String(row[map.assigned_to]) : null,
    created_at: row.created_at ? String(row.created_at) : undefined,
  };
}

function buildContractPayload(
  values: ContractFormValues,
  columnMap: ContractColumnMap
): Record<string, unknown> {
  return {
    [columnMap.contract_number]: values.contract_number.trim(),
    [columnMap.title]: values.title.trim(),
    [columnMap.client]: values.client.trim(),
    [columnMap.deadline]: values.deadline.trim(),
    [columnMap.status]: values.status,
    [columnMap.notes]: values.notes.trim(),
    [columnMap.assigned_to]: values.assigned_to || null,
  };
}

export async function fetchUserProfile(userId: string): Promise<UserProfile> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name')
    .eq('id', userId)
    .single();

  if (error || !data) {
    throw new Error(
      error?.message ||
        "Foydalanuvchi profili (profiles) topilmadi. Administratorga murojaat qiling."
    );
  }

  const role: ProfileRole = data.role === 'admin' ? 'admin' : 'worker';
  return {
    id: String(data.id),
    role,
    full_name: String(data.full_name || ''),
  };
}

export async function fetchWorkerProfiles(): Promise<UserProfile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('id, role, full_name')
    .eq('role', 'worker')
    .order('full_name', { ascending: true });

  if (error) {
    throw new Error(error.message);
  }

  return (data || []).map((row) => ({
    id: String(row.id),
    role: 'worker',
    full_name: String(row.full_name || ''),
  }));
}

export async function fetchContractsForUser(profile: UserProfile): Promise<{
  contracts: ContractRecord[];
  columnMap: ContractColumnMap;
}> {
  let query = supabase.from('contracts').select('*');
  if (profile.role !== 'admin') {
    query = query.eq('assigned_to', profile.id);
  }

  let { data, error } = await query.order('created_at', { ascending: false });

  // Fallback if the contracts table does not have a created_at column
  if (error && error.message?.toLowerCase().includes('created_at')) {
    let retryQuery = supabase.from('contracts').select('*');
    if (profile.role !== 'admin') {
      retryQuery = retryQuery.eq('assigned_to', profile.id);
    }
    const retry = await retryQuery;
    data = retry.data;
    error = retry.error;
  }

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data || []) as Record<string, unknown>[];
  const columnMap = detectContractColumnMap(rows);
  return {
    contracts: rows.map(normalizeContractRow),
    columnMap,
  };
}

export async function createContractRecord(
  values: ContractFormValues,
  columnMap: ContractColumnMap
): Promise<ContractRecord> {
  const payload = buildContractPayload(values, columnMap);
  const { data, error } = await supabase
    .from('contracts')
    .insert([payload])
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Shartnomani saqlashda xatolik yuz berdi.");
  }

  return normalizeContractRow(data as Record<string, unknown>);
}

export async function updateContractRecord(
  id: string,
  values: ContractFormValues,
  columnMap: ContractColumnMap,
  options?: { allowStatusChange?: boolean }
): Promise<ContractRecord> {
  const payload = buildContractPayload(values, columnMap);
  if (options?.allowStatusChange === false) {
    delete payload[columnMap.status];
  }
  const { data, error } = await supabase
    .from('contracts')
    .update(payload)
    .eq('id', id)
    .select('*')
    .single();

  if (error || !data) {
    throw new Error(error?.message || "Shartnomani yangilashda xatolik yuz berdi.");
  }

  return normalizeContractRow(data as Record<string, unknown>);
}

export async function updateContractStatusOnly(
  id: string,
  status: ContractStatus,
  statusColumn: string,
  assignedWorkerId?: string
): Promise<ContractRecord> {
  let query = supabase
    .from('contracts')
    .update({ [statusColumn]: status })
    .eq('id', id);

  if (assignedWorkerId) {
    query = query.eq('assigned_to', assignedWorkerId);
  }

  const { data, error } = await query.select('*').single();

  if (error || !data) {
    throw new Error(error?.message || "Statusni yangilashda xatolik yuz berdi.");
  }

  return normalizeContractRow(data as Record<string, unknown>);
}

export async function deleteContractRecord(id: string): Promise<void> {
  const { error } = await supabase.from('contracts').delete().eq('id', id);
  if (error) {
    throw new Error(error.message || "Shartnomani o'chirishda xatolik yuz berdi.");
  }
}
