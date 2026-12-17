'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { markIntroSkipped } from '@/components/IntroSplash';
import {
  CONTRACT_STATUS_OPTIONS,
  ContractColumnMap,
  ContractFormValues,
  ContractRecord,
  ContractStatus,
  DEFAULT_COLUMN_MAP,
  UserProfile,
  createContractRecord,
  deleteContractRecord,
  fetchContractsForUser,
  fetchUserProfile,
  fetchWorkerProfiles,
  isAvezSharipov,
  isKomilaMamadaliyeva,
  normalizeContractRow,
  updateContractRecord,
  updateContractStatusOnly,
} from '@/lib/supabaseContracts';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  FileText,
  Key,
  Lock,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  User,
  Users,
  Wifi,
  X,
} from 'lucide-react';

const EMPTY_FORM: ContractFormValues = {
  contract_number: '',
  title: '',
  client: '',
  deadline: '',
  status: 'Yangi',
  notes: '',
  assigned_to: null,
};

const STATUS_BADGE_STYLES: Record<ContractStatus, string> = {
  Yangi: 'bg-slate-100 text-[#0F2942] border-slate-300',
  Jarayonda: 'bg-sky-50 text-sky-900 border-sky-200',
  Yakunlangan: 'bg-emerald-50 text-emerald-800 border-emerald-200',
};

export const SupabaseContractsPortal: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Login form state
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  // Data state
  const [contracts, setContracts] = useState<ContractRecord[]>([]);
  const [workers, setWorkers] = useState<UserProfile[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [realtimeStatus, setRealtimeStatus] = useState<
    'connecting' | 'connected' | 'disconnected'
  >('connecting');
  const columnMapRef = useRef<ContractColumnMap>({ ...DEFAULT_COLUMN_MAP });

  // Filters & search
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ContractStatus>('all');

  // Toast feedback
  const [toast, setToast] = useState<string | null>(null);

  // Admin Create/Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingContract, setEditingContract] = useState<ContractRecord | null>(
    null
  );
  const [formValues, setFormValues] = useState<ContractFormValues>(EMPTY_FORM);
  const [savingForm, setSavingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    markIntroSkipped();
  }, []);

  // Admin Delete Confirmation state
  const [deletingContract, setDeletingContract] =
    useState<ContractRecord | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  // Status update busy tracking
  const [updatingStatusId, setUpdatingStatusId] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
    setTimeout(() => {
      setToast((prev) => (prev === message ? null : prev));
    }, 3000);
  }, []);

  const loadWorkspaceData = useCallback(async (userProfile: UserProfile) => {
    setDataLoading(true);
    setDataError(null);
    try {
      const contractsPromise = fetchContractsForUser(userProfile);
      const workersPromise =
        userProfile.role === 'admin'
          ? fetchWorkerProfiles()
          : Promise.resolve([] as UserProfile[]);

      const [contractsResult, workerList] = await Promise.all([
        contractsPromise,
        workersPromise,
      ]);

      columnMapRef.current = contractsResult.columnMap;
      setContracts(contractsResult.contracts);
      setWorkers(workerList);
    } catch (err: any) {
      setDataError(
        err?.message || "Ma'lumotlarni Supabase bazasidan yuklashda xatolik."
      );
    } finally {
      setDataLoading(false);
    }
  }, []);

  const syncContractsSilently = useCallback(async (userProfile: UserProfile) => {
    try {
      const { contracts: latestContracts, columnMap } =
        await fetchContractsForUser(userProfile);
      columnMapRef.current = columnMap;
      setContracts(latestContracts);
    } catch {
      // Keep optimistic realtime state if background refresh fails transiently
    }
  }, []);

  const hydratedUserIdRef = useRef<string | null>(null);

  const hydrateUserSession = useCallback(
    async (activeSession: Session | null) => {
      setSession(activeSession);
      setProfileError(null);

      if (!activeSession?.user) {
        hydratedUserIdRef.current = null;
        setProfile(null);
        setContracts([]);
        setWorkers([]);
        setAuthLoading(false);
        return;
      }

      if (hydratedUserIdRef.current === activeSession.user.id) {
        setAuthLoading(false);
        return;
      }

      hydratedUserIdRef.current = activeSession.user.id;
      setProfile(null);

      try {
        const userProfile = await fetchUserProfile(activeSession.user.id);
        setProfile(userProfile);
        await loadWorkspaceData(userProfile);
      } catch (err: any) {
        hydratedUserIdRef.current = null;
        setProfileError(
          err?.message || "Profil ma'lumotlarini o'qishda xatolik yuz berdi."
        );
      } finally {
        setAuthLoading(false);
      }
    },
    [loadWorkspaceData]
  );

  // 1. Initialize Supabase Auth session & listen to auth state changes
  useEffect(() => {
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) {
          hydrateUserSession(data.session ?? null);
        }
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return;
      if (event === 'INITIAL_SESSION' || event === 'TOKEN_REFRESHED') {
        setSession(nextSession ?? null);
        return;
      }
      hydrateUserSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateUserSession]);

  // 2. Supabase Realtime subscription on `contracts` table
  useEffect(() => {
    if (!profile) return;

    let isActive = true;
    let reloadTimer: ReturnType<typeof setTimeout> | null = null;
    setRealtimeStatus('connecting');

    const scheduleBackgroundSync = () => {
      if (reloadTimer) clearTimeout(reloadTimer);
      reloadTimer = setTimeout(() => {
        if (isActive) {
          syncContractsSilently(profile);
        }
      }, 150);
    };

    const channel = supabase
      .channel(`contracts-live-${profile.id}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'contracts',
        },
        (payload) => {
          if (!isActive) return;

          if (payload.eventType === 'INSERT' && payload.new) {
            const inserted = normalizeContractRow(
              payload.new as Record<string, unknown>
            );
            if (
              profile.role === 'admin' ||
              inserted.assigned_to === profile.id
            ) {
              setContracts((prev) => {
                if (prev.some((item) => item.id === inserted.id)) {
                  return prev.map((item) =>
                    item.id === inserted.id ? inserted : item
                  );
                }
                return [inserted, ...prev];
              });
            }
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const updated = normalizeContractRow(
              payload.new as Record<string, unknown>
            );
            setContracts((prev) => {
              const exists = prev.some((item) => item.id === updated.id);
              if (profile.role === 'admin') {
                return exists
                  ? prev.map((item) => (item.id === updated.id ? updated : item))
                  : [updated, ...prev];
              }
              if (updated.assigned_to === profile.id) {
                return exists
                  ? prev.map((item) => (item.id === updated.id ? updated : item))
                  : [updated, ...prev];
              }
              return prev.filter((item) => item.id !== updated.id);
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const deletedId = String(
              (payload.old as Record<string, unknown>).id ?? ''
            );
            if (deletedId) {
              setContracts((prev) =>
                prev.filter((item) => item.id !== deletedId)
              );
            }
          }

          scheduleBackgroundSync();
        }
      )
      .subscribe((status) => {
        if (!isActive) return;
        if (status === 'SUBSCRIBED') {
          setRealtimeStatus('connected');
        } else if (
          status === 'CHANNEL_ERROR' ||
          status === 'TIMED_OUT' ||
          status === 'CLOSED'
        ) {
          setRealtimeStatus('disconnected');
        }
      });

    return () => {
      isActive = false;
      if (reloadTimer) clearTimeout(reloadTimer);
      supabase.removeChannel(channel);
    };
  }, [profile, syncContractsSilently]);

  const workerNameById = useMemo(() => {
    const map = new Map<string, string>();
    workers.forEach((w) => {
      map.set(w.id, w.full_name);
    });
    if (profile) {
      map.set(profile.id, profile.full_name);
    }
    return map;
  }, [workers, profile]);

  const filteredContracts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return contracts.filter((c) => {
      if (statusFilter !== 'all' && c.status !== statusFilter) return false;
      if (!q) return true;
      const assignedName = c.assigned_to
        ? (workerNameById.get(c.assigned_to) || '').toLowerCase()
        : '';
      return (
        c.contract_number.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.client.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q) ||
        c.status.toLowerCase().includes(q) ||
        assignedName.includes(q)
      );
    });
  }, [contracts, statusFilter, searchQuery]);

  const stats = useMemo(() => {
    return {
      total: contracts.length,
      newCount: contracts.filter((c) => c.status === 'Yangi').length,
      inProgress: contracts.filter((c) => c.status === 'Jarayonda').length,
      completed: contracts.filter((c) => c.status === 'Yakunlangan').length,
    };
  }, [contracts]);

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoginError(null);
    setSubmittingLogin(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        setLoginError(
          error.message === 'Invalid login credentials'
            ? "Email yoki parol noto'g'ri."
            : error.message
        );
      }
    } catch (err: any) {
      setLoginError(err?.message || 'Tizimga kirishda xatolik yuz berdi.');
    } finally {
      setSubmittingLogin(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setProfile(null);
    setContracts([]);
    setWorkers([]);
  }

  function openCreateModal() {
    setEditingContract(null);
    setFormValues({
      ...EMPTY_FORM,
      assigned_to: workers[0]?.id ?? null,
    });
    setFormError(null);
    setIsModalOpen(true);
  }

  function openEditModal(contract: ContractRecord) {
    setEditingContract(contract);
    setFormValues({
      contract_number: contract.contract_number,
      title: contract.title,
      client: contract.client,
      deadline: contract.deadline,
      status: contract.status,
      notes: contract.notes,
      assigned_to: contract.assigned_to,
    });
    setFormError(null);
    setIsModalOpen(true);
  }

  async function handleSubmitModal(e: React.FormEvent) {
    e.preventDefault();
    if (!profile || profile.role !== 'admin') return;
    setFormError(null);
    setSavingForm(true);

    try {
      const canEditStatus =
        isAvezSharipov(profile.full_name, session?.user?.email) ||
        isKomilaMamadaliyeva(profile.full_name, session?.user?.email);
      if (editingContract) {
        const updated = await updateContractRecord(
          editingContract.id,
          canEditStatus
            ? formValues
            : { ...formValues, status: editingContract.status },
          columnMapRef.current,
          { allowStatusChange: canEditStatus }
        );
        setContracts((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        showToast('Shartnoma muvaffaqiyatli yangilandi');
      } else {
        const created = await createContractRecord(
          canEditStatus ? formValues : { ...formValues, status: 'Yangi' },
          columnMapRef.current
        );
        setContracts((prev) =>
          prev.some((c) => c.id === created.id) ? prev : [created, ...prev]
        );
        showToast("Yangi shartnoma qo'shildi");
      }
      setIsModalOpen(false);
    } catch (err: any) {
      setFormError(err?.message || "Saqlashda xatolik yuz berdi.");
    } finally {
      setSavingForm(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deletingContract || !profile || profile.role !== 'admin') return;
    setDeletingBusy(true);
    try {
      await deleteContractRecord(deletingContract.id);
      setContracts((prev) => prev.filter((c) => c.id !== deletingContract.id));
      setDeletingContract(null);
      showToast("Shartnoma o'chirildi");
    } catch (err: any) {
      setDataError(err?.message || "O'chirishda xatolik yuz berdi.");
    } finally {
      setDeletingBusy(false);
    }
  }

  async function handleStatusChange(
    contract: ContractRecord,
    nextStatus: ContractStatus
  ) {
    if (!profile) return;
    if (
      !isAvezSharipov(profile.full_name, session?.user?.email) &&
      !isKomilaMamadaliyeva(profile.full_name, session?.user?.email)
    ) {
      setDataError(
        "Shartnoma holatini faqat Avez Sharipov va Mamadaliyeva K.R. o'zgartira oladi."
      );
      return;
    }
    if (profile.role === 'worker' && contract.assigned_to !== profile.id) {
      return;
    }

    const previousStatus = contract.status;
    setUpdatingStatusId(contract.id);
    setContracts((prev) =>
      prev.map((c) => (c.id === contract.id ? { ...c, status: nextStatus } : c))
    );

    try {
      const updated = await updateContractStatusOnly(
        contract.id,
        nextStatus,
        columnMapRef.current.status,
        profile.role === 'worker' ? profile.id : undefined
      );
      setContracts((prev) =>
        prev.map((c) => (c.id === updated.id ? updated : c))
      );
      showToast(`Status yangilandi: ${nextStatus}`);
    } catch (err: any) {
      // Revert optimistic update on failure
      setContracts((prev) =>
        prev.map((c) =>
          c.id === contract.id ? { ...c, status: previousStatus } : c
        )
      );
      setDataError(err?.message || 'Statusni yangilab bo‘lmadi.');
    } finally {
      setUpdatingStatusId(null);
    }
  }

  // Loading spinner while checking initial auth
  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-7 h-7 text-[#0F2942] animate-spin" />
          <p className="text-sm font-medium text-slate-600">Tekshirilmoqda...</p>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated -> Login screen (contracts table is never rendered)
  if (!session) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs mb-5">
            <img
              src="/logo-ifbil.webp"
              alt="IFBIL"
              className="w-11 h-11 object-contain"
            />
            <div className="h-7 w-px bg-slate-200" />
            <img
              src="/logo-slipc.webp"
              alt="SLIPC"
              className="w-11 h-11 object-contain"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2942] font-display">
            Shartnomalar bo&apos;limi
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Davom etish uchun Supabase hisobingiz bilan tizimga kiring
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="h-1.5 w-full bg-[#0F2942]" />
            <div className="p-6 sm:p-8">
              {loginError && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{loginError}</span>
                </div>
              )}

              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] uppercase tracking-wider mb-1.5">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="xodim@slipc-lab.uz"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] uppercase tracking-wider mb-1.5">
                    Parol
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="password"
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Parolingizni kiriting"
                      className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingLogin}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {submittingLogin ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Kirilmoqda...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Tizimga kirish</span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0F2942]" />
                  <span>Supabase Auth</span>
                </span>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1 text-[#0F2942] hover:underline font-medium"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Asosiy sayt</span>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // 2. Authenticated but profile lookup failed
  if (profileError || !profile) {
    return (
      <div className="min-h-screen bg-[#F8FAFC] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-slate-200 shadow-sm p-7 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h2 className="text-lg font-bold text-[#0F2942]">
            Profil topilmadi
          </h2>
          <p className="text-sm text-slate-600">
            {profileError ||
              "Sizning Supabase Auth hisobingiz uchun `profiles` jadvalida yozuv mavjud emas."}
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F2942] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              <span>Asosiy sayt</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const isAdmin = profile.role === 'admin';
  const canChangeStatus =
    isAvezSharipov(profile.full_name, session.user.email) ||
    isKomilaMamadaliyeva(profile.full_name, session.user.email);

  // 3. Authenticated Workspace
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col text-slate-900">
      {/* Toast notification */}
      {toast && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#0F2942] text-white px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2 text-xs font-medium">
          <Check className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Top Navigation */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-ifbil.webp"
              alt="IFBIL"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2.5">
                <span className="font-bold text-[#0F2942] text-base tracking-tight font-display truncate">
                  Shartnomalar
                </span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium border ${
                    realtimeStatus === 'connected'
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border-slate-200'
                  }`}
                >
                  <Wifi className="w-3 h-3" />
                  <span>
                    {realtimeStatus === 'connected' ? 'Jonli' : 'Ulanmoqda'}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200">
              <User className="w-3.5 h-3.5 text-[#0F2942]" />
              <span className="text-xs font-semibold text-[#0F2942]">
                {profile.full_name || session.user.email}
              </span>
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                  isAdmin
                    ? 'bg-[#0F2942] text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}
              >
                {isAdmin ? 'Admin' : 'Xodim'}
              </span>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-[#0F2942] bg-white border border-slate-200 hover:bg-slate-50 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Asosiy sayt</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-xl text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] tracking-tight font-display">
              {isAdmin ? 'Barcha shartnomalar' : 'Mening shartnomalarim'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              {isAdmin
                ? `Xush kelibsiz, ${profile.full_name || 'Admin'}. Barcha shartnomalarni boshqarish paneli.`
                : `Xush kelibsiz, ${profile.full_name || 'Xodim'}. Sizga biriktirilgan shartnomalar ro'yxati.`}
            </p>
          </div>

          {isAdmin && (
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Yangi shartnoma qo&apos;shish</span>
            </button>
          )}
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-medium text-slate-500">Jami</span>
            <p className="text-2xl font-bold text-[#0F2942] mt-1 font-mono">
              {stats.total}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-medium text-slate-500">Yangi</span>
            <p className="text-2xl font-bold text-[#0F2942] mt-1 font-mono">
              {stats.newCount}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-medium text-sky-700">Jarayonda</span>
            <p className="text-2xl font-bold text-sky-800 mt-1 font-mono">
              {stats.inProgress}
            </p>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 p-4">
            <span className="text-xs font-medium text-emerald-700">
              Yakunlangan
            </span>
            <p className="text-2xl font-bold text-emerald-700 mt-1 font-mono">
              {stats.completed}
            </p>
          </div>
        </div>

        {/* Filter & Search Toolbar */}
        <div className="bg-white rounded-2xl border border-slate-200 p-4 flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {(['all', ...CONTRACT_STATUS_OPTIONS] as const).map((statusKey) => {
              const active = statusFilter === statusKey;
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#0F2942] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {statusKey === 'all' ? 'Barchasi' : statusKey}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1 md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ism, familiya, shartnoma raqami, nomi..."
                className="w-full pl-9 pr-3.5 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
              />
            </div>

            <button
              type="button"
              onClick={() => loadWorkspaceData(profile)}
              disabled={dataLoading}
              title="Qayta yuklash"
              className="p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F2942] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${dataLoading ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Database Error Banner */}
        {dataError && (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 flex items-start justify-between gap-3 text-red-700 text-xs sm:text-sm">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{dataError}</span>
            </div>
            <button
              type="button"
              onClick={() => setDataError(null)}
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Clean Modern Contracts Table */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          {dataLoading && contracts.length === 0 ? (
            <div className="py-16 text-center text-slate-500 flex flex-col items-center gap-3">
              <RefreshCw className="w-6 h-6 text-[#0F2942] animate-spin" />
              <span className="text-sm">Shartnomalar yuklanmoqda...</span>
            </div>
          ) : filteredContracts.length === 0 ? (
            <div className="py-16 px-4 text-center text-slate-500 space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-600">
                {contracts.length === 0
                  ? isAdmin
                    ? "Hozircha shartnomalar mavjud emas."
                    : "Sizga biriktirilgan shartnomalar hozircha mavjud emas."
                  : "Qidiruv bo'yicha mos shartnoma topilmadi."}
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wider text-[#0F2942]">
                    <th className="py-3.5 px-4 whitespace-nowrap">Raqami</th>
                    <th className="py-3.5 px-4 min-w-[240px]">Nomi</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Buyurtmachi</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Muddati</th>
                    <th className="py-3.5 px-4 whitespace-nowrap">
                      Ijrochi xodim
                    </th>
                    <th className="py-3.5 px-4 whitespace-nowrap">Statusi</th>
                    {isAdmin && (
                      <th className="py-3.5 px-4 text-right whitespace-nowrap">
                        Amallar
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                  {filteredContracts.map((contract) => {
                    const assignedName = contract.assigned_to
                      ? workerNameById.get(contract.assigned_to) ||
                        'Biriktirilgan'
                      : 'Biriktirilmagan';

                    return (
                      <tr
                        key={contract.id}
                        className="hover:bg-slate-50/70 transition-colors"
                      >
                        <td className="py-3.5 px-4 font-mono font-semibold text-[#0F2942] whitespace-nowrap align-top">
                          {contract.contract_number || '—'}
                        </td>

                        <td className="py-3.5 px-4 align-top">
                          <div className="font-semibold text-slate-900 leading-snug">
                            {contract.title || '—'}
                          </div>
                          {contract.notes && (
                            <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                              {contract.notes}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 text-slate-700 align-top whitespace-nowrap">
                          {contract.client || '—'}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-xs text-slate-600 align-top whitespace-nowrap">
                          {contract.deadline || '—'}
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1.5 text-xs font-medium ${
                              contract.assigned_to
                                ? 'text-[#0F2942]'
                                : 'text-slate-400'
                            }`}
                          >
                            <Users className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{assignedName}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 align-top whitespace-nowrap">
                          {canChangeStatus ? (
                            <select
                              value={contract.status}
                              disabled={updatingStatusId === contract.id}
                              onChange={(e) =>
                                handleStatusChange(
                                  contract,
                                  e.target.value as ContractStatus
                                )
                              }
                              aria-label={`Status ${contract.contract_number}`}
                              className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 disabled:opacity-50 ${
                                STATUS_BADGE_STYLES[contract.status]
                              }`}
                            >
                              {CONTRACT_STATUS_OPTIONS.map((statusOption) => (
                                <option key={statusOption} value={statusOption}>
                                  {statusOption}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <span
                              title="Holatni faqat Avez Sharipov o'zgartira oladi"
                              className={`inline-flex items-center text-xs font-semibold px-2.5 py-1.5 rounded-lg border ${
                                STATUS_BADGE_STYLES[contract.status]
                              }`}
                            >
                              {contract.status}
                            </span>
                          )}
                        </td>

                        {isAdmin && (
                          <td className="py-3.5 px-4 align-top whitespace-nowrap text-right">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEditModal(contract)}
                                title="Tahrirlash"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white hover:border-[#0F2942] text-[#0F2942] text-xs font-medium transition-colors cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                <span className="hidden xl:inline">
                                  Tahrirlash
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingContract(contract)}
                                title="O'chirish"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-red-200 bg-red-50/70 hover:bg-red-100 text-red-700 text-xs font-medium transition-colors cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span className="hidden xl:inline">
                                  O&apos;chirish
                                </span>
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      {/* Admin Add / Edit Modal */}
      {isAdmin && isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2942]/40 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white w-full max-w-xl rounded-2xl border border-slate-200 shadow-xl overflow-hidden my-auto">
            <div className="h-1 w-full bg-[#0F2942]" />
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#0F2942]">
                {editingContract
                  ? 'Shartnomani tahrirlash'
                  : "Yangi shartnoma qo'shish"}
              </h3>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitModal} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                    Shartnoma raqami
                  </label>
                  <input
                    type="text"
                    required
                    value={formValues.contract_number}
                    onChange={(e) =>
                      setFormValues({
                        ...formValues,
                        contract_number: e.target.value,
                      })
                    }
                    placeholder="Masalan: SH-2026/01"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                    Muddati
                  </label>
                  <input
                    type="text"
                    required
                    value={formValues.deadline}
                    onChange={(e) =>
                      setFormValues({ ...formValues, deadline: e.target.value })
                    }
                    placeholder="Masalan: 31.12.2026"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                  Nomi
                </label>
                <input
                  type="text"
                  required
                  value={formValues.title}
                  onChange={(e) =>
                    setFormValues({ ...formValues, title: e.target.value })
                  }
                  placeholder="Shartnoma nomi yoki mavzusi"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                    Buyurtmachi
                  </label>
                  <input
                    type="text"
                    required
                    value={formValues.client}
                    onChange={(e) =>
                      setFormValues({ ...formValues, client: e.target.value })
                    }
                    placeholder="Buyurtmachi tashkilot yoki shaxs"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                    Statusi
                  </label>
                  <select
                    value={formValues.status}
                    disabled={!canChangeStatus}
                    onChange={(e) =>
                      setFormValues({
                        ...formValues,
                        status: e.target.value as ContractStatus,
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942] disabled:bg-slate-100 disabled:text-slate-500 disabled:cursor-not-allowed"
                  >
                    {CONTRACT_STATUS_OPTIONS.map((statusOption) => (
                      <option key={statusOption} value={statusOption}>
                        {statusOption}
                      </option>
                    ))}
                  </select>
                  {!canChangeStatus && (
                    <p className="text-[11px] text-slate-500 mt-1">
                      Holatni faqat Avez Sharipov o&apos;zgartira oladi.
                    </p>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                  Ijrochi xodim
                </label>
                <select
                  value={formValues.assigned_to ?? ''}
                  onChange={(e) =>
                    setFormValues({
                      ...formValues,
                      assigned_to: e.target.value ? e.target.value : null,
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                >
                  <option value="">— Xodimni tanlang —</option>
                  {workers.map((worker) => (
                    <option key={worker.id} value={worker.id}>
                      {worker.full_name}
                    </option>
                  ))}
                </select>
                {workers.length === 0 && (
                  <p className="text-[11px] text-amber-600 mt-1">
                    `profiles` jadvalida `role = &apos;worker&apos;` bo&apos;lgan
                    xodimlar topilmadi.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#0F2942] mb-1">
                  Izoh
                </label>
                <textarea
                  rows={3}
                  value={formValues.notes}
                  onChange={(e) =>
                    setFormValues({ ...formValues, notes: e.target.value })
                  }
                  placeholder="Qo'shimcha izoh (ixtiyoriy)"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  disabled={savingForm}
                  className="px-5 py-2 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {savingForm ? 'Saqlanmoqda...' : 'Saqlash'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Admin Delete Confirmation Modal */}
      {isAdmin && deletingContract && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F2942]/40 backdrop-blur-xs">
          <div className="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-xl p-6 space-y-4">
            <h3 className="text-base font-bold text-[#0F2942]">
              Shartnomani o&apos;chirish
            </h3>
            <p className="text-sm text-slate-600">
              <span className="font-semibold text-[#0F2942]">
                {deletingContract.contract_number}
              </span>{' '}
              — &ldquo;{deletingContract.title}&rdquo; shartnomasini bazadan
              o&apos;chirmoqchimisiz?
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeletingContract(null)}
                disabled={deletingBusy}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Bekor qilish
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deletingBusy}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer"
              >
                {deletingBusy ? "O'chirilmoqda..." : "Ha, o'chirish"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
