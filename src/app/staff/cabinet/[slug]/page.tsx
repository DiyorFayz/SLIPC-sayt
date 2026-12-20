'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import {
  ContractStatus,
  INITIAL_LAB_CONTRACTS,
  LabContract,
} from '@/data/contractsData';
import {
  ContractTrackingPatch,
  LAB_CONTRACTS_TABLE,
  createLabContractInSupabase,
  deleteLabContractInSupabase,
  fetchLabContractsFromSupabase,
  filterContractsForStaff,
  getCabinetStaffById,
  mapDbRowToLabContract,
  updateLabContractInSupabase,
  updateLabContractStatusInSupabase,
  updateLabContractTrackingInSupabase,
} from '@/lib/staffContracts';
import {
  fetchUserProfile,
  isAvezSharipov,
  isKomilaMamadaliyeva,
  UserProfile,
} from '@/lib/supabaseContracts';
import { ContractsBoard } from '@/components/ContractsBoard';
import { markIntroSkipped } from '@/components/IntroSplash';
import {
  AlertCircle,
  ArrowLeft,
  Award,
  BarChart3,
  Briefcase,
  ExternalLink,
  Eye,
  EyeOff,
  FileText,
  Key,
  Lock,
  LogOut,
  Mail,
  RefreshCw,
  ShieldCheck,
  Wifi,
} from 'lucide-react';

const STAFF_CABINET_PASSCODE = 'slipc2026';

interface StaffCabinetPageProps {
  params: {
    slug: string;
  };
}

function upsertContractList(
  list: LabContract[],
  contract: LabContract
): LabContract[] {
  const exists = list.some((c) => c.id === contract.id);
  return exists
    ? list.map((c) => (c.id === contract.id ? contract : c))
    : [contract, ...list];
}

export default function StaffCabinetPage({ params }: StaffCabinetPageProps) {
  const member = getCabinetStaffById(params.slug);
  const isSharipovCabinet = member?.id === 'sharipov';
  const isKomilaCabinet = member?.id === 'mamadaliyeva';
  const isAdminCabinet = isSharipovCabinet || isKomilaCabinet;
  const requiresAuth = isAdminCabinet;
  const canChangeStatus = isAdminCabinet;
  const canEditContract = isAdminCabinet;
  const canCreateContract = isAdminCabinet;
  const canDeleteContract = isAdminCabinet;

  // Supabase Auth state (used for admin cabinets: Avez Sharipov & Mamadaliyeva K.R.)
  const [session, setSession] = useState<Session | null>(null);
  const [authProfile, setAuthProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(requiresAuth);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [submittingLogin, setSubmittingLogin] = useState(false);

  // Simple password gate state (used for all non-admin employee cabinets)
  const [staffPasscodeChecked, setStaffPasscodeChecked] = useState(requiresAuth);
  const [staffUnlocked, setStaffUnlocked] = useState(false);
  const [staffPassword, setStaffPassword] = useState('');
  const [staffLoginError, setStaffLoginError] = useState<string | null>(null);
  const [showStaffPassword, setShowStaffPassword] = useState(false);

  // Contracts state
  const [allContracts, setAllContracts] = useState<LabContract[]>([]);
  const [loadingContracts, setLoadingContracts] = useState(true);
  const [dbError, setDbError] = useState<string | null>(null);
  const [dbReady, setDbReady] = useState(false);
  const [realtimeConnected, setRealtimeConnected] = useState(false);

  const isAuthorizedCabinetOwner = useMemo(() => {
    if (!requiresAuth) return true;
    if (!session?.user) return false;
    if (isKomilaCabinet) {
      return (
        isKomilaMamadaliyeva(authProfile?.full_name, session.user.email) ||
        isAvezSharipov(authProfile?.full_name, session.user.email) ||
        authProfile?.role === 'admin'
      );
    }
    return (
      isAvezSharipov(authProfile?.full_name, session.user.email) ||
      isKomilaMamadaliyeva(authProfile?.full_name, session.user.email) ||
      authProfile?.role === 'admin'
    );
  }, [requiresAuth, isKomilaCabinet, session, authProfile]);

  const hydrateAuthSession = useCallback(
    async (activeSession: Session | null) => {
      if (!requiresAuth) {
        setAuthLoading(false);
        return;
      }

      setSession(activeSession);
      setAuthProfile(null);

      if (!activeSession?.user) {
        setAllContracts([]);
        setAuthLoading(false);
        return;
      }

      try {
        const profile = await fetchUserProfile(activeSession.user.id);
        setAuthProfile(profile);
      } catch {
        // Profile row is optional if email matches Avez Sharipov
        setAuthProfile(null);
      } finally {
        setAuthLoading(false);
      }
    },
    [requiresAuth]
  );

  // Mark intro as skipped whenever returning to main site from a cabinet
  useEffect(() => {
    markIntroSkipped();
  }, []);

  // Check sessionStorage unlock state for non-admin staff cabinets
  useEffect(() => {
    if (requiresAuth || !member) {
      setStaffPasscodeChecked(true);
      return;
    }
    try {
      const saved = sessionStorage.getItem(
        `slipc_staff_cabinet_unlocked_${member.id}`
      );
      setStaffUnlocked(saved === '1');
    } catch {
      setStaffUnlocked(false);
    } finally {
      setStaffPasscodeChecked(true);
    }
  }, [requiresAuth, member]);

  // Check Supabase Auth session when opening protected admin cabinets
  useEffect(() => {
    if (!requiresAuth) return;
    let mounted = true;

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) hydrateAuthSession(data.session ?? null);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (mounted) {
        hydrateAuthSession(nextSession ?? null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [requiresAuth, hydrateAuthSession]);

  const syncFromSupabaseSilently = useCallback(async () => {
    try {
      const rows = await fetchLabContractsFromSupabase();
      setAllContracts(rows);
      setDbReady(true);
      setDbError(null);
    } catch {
      // Keep current view if background refresh transiently fails
    }
  }, []);

  // Load contracts & subscribe to Realtime only when authorized / unlocked
  useEffect(() => {
    if (!member) return;
    if (requiresAuth && (authLoading || !isAuthorizedCabinetOwner)) return;
    if (!requiresAuth && (!staffPasscodeChecked || !staffUnlocked)) return;

    let active = true;
    let syncTimer: ReturnType<typeof setTimeout> | null = null;

    async function init() {
      setLoadingContracts(true);
      try {
        const rows = await fetchLabContractsFromSupabase();
        if (!active) return;
        setAllContracts(rows);
        setDbReady(true);
        setDbError(null);
      } catch (err: any) {
        if (!active) return;
        const msg = err?.message || '';
        const lower = msg.toLowerCase();
        setDbReady(false);
        if (
          lower.includes('permission denied') ||
          lower.includes('row-level security') ||
          lower.includes('42501')
        ) {
          setDbError(
            "Supabase'da 'lab_contracts' jadvaliga kirish ruxsati berilmagan (permission denied). Supabase SQL Editor'da yangilangan supabase/lab_contracts.sql skriptini ishga tushiring."
          );
        } else if (
          lower.includes('schema cache') ||
          lower.includes('does not exist') ||
          lower.includes('could not find the table')
        ) {
          setDbError(
            "Supabase bazasida 'lab_contracts' jadvali hali yaratilmagan. Barcha qurilmalarda real vaqtda ishlashi uchun Supabase SQL Editor'da supabase/lab_contracts.sql faylini 1 marta ishga tushiring."
          );
        } else {
          setDbError(`Supabase bazasiga ulanishda xatolik: ${msg}`);
        }
      } finally {
        if (active) setLoadingContracts(false);
      }
    }

    init();

    const scheduleSilentSync = () => {
      if (syncTimer) clearTimeout(syncTimer);
      syncTimer = setTimeout(() => {
        if (active) syncFromSupabaseSilently();
      }, 150);
    };

    const channel = supabase
      .channel(`lab-contracts-realtime-${params.slug}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: LAB_CONTRACTS_TABLE,
        },
        (payload) => {
          if (!active) return;

          if (
            (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') &&
            payload.new
          ) {
            const incoming = mapDbRowToLabContract(
              payload.new as Record<string, unknown>
            );
            setAllContracts((prev) => upsertContractList(prev, incoming));
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const deletedId = String(
              (payload.old as Record<string, unknown>).id ?? ''
            );
            if (deletedId) {
              setAllContracts((prev) =>
                prev.filter((c) => c.id !== deletedId)
              );
            }
          }

          scheduleSilentSync();
        }
      )
      .subscribe((status) => {
        if (active) {
          setRealtimeConnected(status === 'SUBSCRIBED');
        }
      });

    return () => {
      active = false;
      if (syncTimer) clearTimeout(syncTimer);
      supabase.removeChannel(channel);
    };
  }, [
    member,
    requiresAuth,
    authLoading,
    isAuthorizedCabinetOwner,
    staffPasscodeChecked,
    staffUnlocked,
    params.slug,
    syncFromSupabaseSilently,
  ]);

  const staffContracts = useMemo(() => {
    if (!member) return [];
    if (member.id === 'mamadaliyeva' || member.id === 'mamajonova') {
      return allContracts;
    }
    return filterContractsForStaff(allContracts, member.id);
  }, [allContracts, member]);

  const nextTr = useMemo(() => {
    return (
      (allContracts.length > 0
        ? Math.max(...allContracts.map((c) => c.tr || 0))
        : 0) + 1
    );
  }, [allContracts]);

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
      setLoginError(err?.message || 'Kirishda xatolik yuz berdi.');
    } finally {
      setSubmittingLogin(false);
    }
  }

  async function handleLogout() {
    await supabase.auth.signOut();
    setSession(null);
    setAuthProfile(null);
    setAllContracts([]);
  }

  function handleStaffPasscodeLogin(e: React.FormEvent) {
    e.preventDefault();
    if (!member) return;
    if (staffPassword.trim() === STAFF_CABINET_PASSCODE) {
      setStaffLoginError(null);
      setStaffUnlocked(true);
      setStaffPassword('');
      try {
        sessionStorage.setItem(
          `slipc_staff_cabinet_unlocked_${member.id}`,
          '1'
        );
      } catch {
        // Ignore sessionStorage restrictions if unavailable
      }
    } else {
      setStaffLoginError("Parol noto'g'ri. Qaytadan urinib ko'ring.");
    }
  }

  function handleStaffLock() {
    if (member) {
      try {
        sessionStorage.removeItem(
          `slipc_staff_cabinet_unlocked_${member.id}`
        );
      } catch {
        // Ignore sessionStorage restrictions
      }
    }
    setStaffUnlocked(false);
    setStaffPassword('');
    setStaffLoginError(null);
    setAllContracts([]);
  }

  async function handleStatusChange(id: string, newStatus: ContractStatus) {
    if (!canChangeStatus || !isAuthorizedCabinetOwner) return;
    if (!dbReady) {
      throw new Error(
        "Supabase 'lab_contracts' jadvali ulanmagan. Avval supabase/lab_contracts.sql skriptini ishga tushiring."
      );
    }
    const updatedRow = await updateLabContractStatusInSupabase(id, newStatus);
    setAllContracts((prev) => upsertContractList(prev, updatedRow));
  }

  async function handleSaveEdit(edited: LabContract) {
    if (!canEditContract || !isAuthorizedCabinetOwner) return;
    if (!dbReady) {
      throw new Error(
        "Supabase 'lab_contracts' jadvali ulanmagan. Avval supabase/lab_contracts.sql skriptini ishga tushiring."
      );
    }
    const existing = allContracts.find((c) => c.id === edited.id);
    const payload: LabContract = {
      ...edited,
      status: canChangeStatus
        ? edited.status
        : existing?.status ?? edited.status,
    };
    const updatedRow = await updateLabContractInSupabase(payload);
    setAllContracts((prev) => upsertContractList(prev, updatedRow));
  }

  async function handleCreateContract(created: LabContract) {
    if (!canCreateContract || !isAuthorizedCabinetOwner) return;
    if (!dbReady) {
      throw new Error(
        "Supabase 'lab_contracts' jadvali ulanmagan. Avval supabase/lab_contracts.sql skriptini ishga tushiring."
      );
    }
    const insertedRow = await createLabContractInSupabase(created);
    setAllContracts((prev) => upsertContractList(prev, insertedRow));
  }

  async function handleDeleteContract(id: string) {
    if (!canDeleteContract || !isAuthorizedCabinetOwner) return;
    if (!dbReady) {
      throw new Error(
        "Supabase 'lab_contracts' jadvali ulanmagan. Avval supabase/lab_contracts.sql skriptini ishga tushiring."
      );
    }
    await deleteLabContractInSupabase(id);
    setAllContracts((prev) => prev.filter((c) => c.id !== id));
  }

  async function handleUpdateTracking(id: string, patch: ContractTrackingPatch) {
    if (!isAdminCabinet || !isAuthorizedCabinetOwner) return;
    if (!dbReady) {
      throw new Error(
        "Supabase 'lab_contracts' jadvali ulanmagan. Avval supabase/lab_contracts.sql skriptini ishga tushiring."
      );
    }
    const updatedRow = await updateLabContractTrackingInSupabase(id, patch);
    setAllContracts((prev) => upsertContractList(prev, updatedRow));
  }

  if (!member) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE2EF] shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0F2942] flex items-center justify-center mx-auto">
            <Briefcase className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F2942] font-display">
            Xodim kabineti topilmadi
          </h1>
          <p className="text-sm text-[#5C6478]">
            So&apos;ralgan xodim bo&apos;yicha shaxsiy kabinet mavjud emas.
          </p>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Asosiy saytga qaytish</span>
          </Link>
        </div>
      </div>
    );
  }

  if ((requiresAuth && authLoading) || (!requiresAuth && !staffPasscodeChecked)) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <RefreshCw className="w-7 h-7 text-[#0F2942] animate-spin" />
          <p className="text-sm font-medium text-slate-600">Tekshirilmoqda...</p>
        </div>
      </div>
    );
  }

  // Login Gate: Supabase Auth (email + password) for admin cabinets, or password-only for staff cabinets
  if ((requiresAuth && !session) || (!requiresAuth && !staffUnlocked)) {
    const activeError = requiresAuth ? loginError : staffLoginError;

    return (
      <div className="min-h-screen bg-[#F4F6FB] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
        <div className="sm:mx-auto sm:w-full sm:max-w-md text-center">
          <div className="inline-flex items-center gap-3 p-2.5 rounded-2xl bg-white border border-slate-200 shadow-xs mb-5">
            <img
              src="/logo-ifbil.webp"
              alt="IFBIL"
              className="w-11 h-11 object-contain"
            />
            <div className="h-7 w-px bg-slate-200" />
            <img
              src={member.image}
              alt={member.name}
              className="w-11 h-11 rounded-xl object-cover object-top"
            />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#0F2942] font-display">
            {member.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            {requiresAuth
              ? 'Kabinetga kirish uchun Supabase Email va parolingizni kiriting'
              : 'Kabinetga kirish uchun parolni kiriting'}
          </p>
        </div>

        <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div className="h-1.5 w-full bg-[#0F2942]" />
            <div className="p-6 sm:p-8">
              {activeError && (
                <div className="mb-5 p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-red-700 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{activeError}</span>
                </div>
              )}

              <form
                onSubmit={requiresAuth ? handleLogin : handleStaffPasscodeLogin}
                className="space-y-4"
              >
                {requiresAuth && (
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
                        placeholder={
                          isKomilaCabinet
                            ? 'mamadaliyeva@slipc-lab.uz'
                            : 'a.sharipov@slipc-lab.uz'
                        }
                        className="w-full pl-10 pr-3.5 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[#0F2942] uppercase tracking-wider mb-1.5">
                    Parol
                  </label>
                  <div className="relative">
                    <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type={
                        requiresAuth
                          ? 'password'
                          : showStaffPassword
                          ? 'text'
                          : 'password'
                      }
                      required
                      value={requiresAuth ? password : staffPassword}
                      onChange={(e) => {
                        if (requiresAuth) {
                          setPassword(e.target.value);
                        } else {
                          setStaffPassword(e.target.value);
                          if (staffLoginError) setStaffLoginError(null);
                        }
                      }}
                      placeholder="Parolni kiriting"
                      autoFocus={!requiresAuth}
                      className="w-full pl-10 pr-10 py-2.5 text-sm text-slate-900 bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#0F2942]/15 focus:border-[#0F2942]"
                    />
                    {!requiresAuth && (
                      <button
                        type="button"
                        onClick={() => setShowStaffPassword((v) => !v)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                        title={
                          showStaffPassword
                            ? 'Parolni yashirish'
                            : "Parolni ko'rsatish"
                        }
                      >
                        {showStaffPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={requiresAuth && submittingLogin}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-sm font-semibold transition-colors disabled:opacity-50 cursor-pointer"
                >
                  {requiresAuth && submittingLogin ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      <span>Tekshirilmoqda...</span>
                    </>
                  ) : (
                    <>
                      <Lock className="w-4 h-4" />
                      <span>Kabinetga kirish</span>
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#0F2942]" />
                  <span>{requiresAuth ? 'Supabase Auth' : 'Xodim kabineti'}</span>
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

  // Logged into Supabase Auth, but NOT authorized for this admin cabinet
  if (requiresAuth && session && !isAuthorizedCabinetOwner) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE2EF] shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-red-50 text-red-600 flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F2942] font-display">
            Kirish taqiqlangan
          </h1>
          <p className="text-sm text-[#5C6478]">
            {isKomilaCabinet ? (
              <>
                Ushbu admin kabinet faqat <strong>{member.name}</strong> yoki
                administrator hisobi orqali ochiladi.
              </>
            ) : (
              <>
                Ushbu admin kabinet faqat <strong>Professor Avez Sharipov</strong>{' '}
                yoki administrator hisobi orqali ochiladi.
              </>
            )}{' '}
            Hozirgi hisob ({session.user.email}) uchun ruxsat yo&apos;q.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-xs font-semibold cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Chiqish</span>
            </button>
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-50"
            >
              <span>Asosiy sayt</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex flex-col">
      {/* Top Navbar */}
      <header className="bg-white border-b border-[#DDE2EF] sticky top-0 z-30 shadow-xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/logo-ifbil.webp"
              alt="IFBIL"
              className="w-9 h-9 object-contain shrink-0"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-bold text-[#0F2942] text-sm sm:text-base tracking-tight font-display truncate">
                  Xodim Kabineti
                </span>
                <span className="px-2 py-0.5 rounded-full bg-[#E3F1EC] text-[#12715A] text-[10px] font-mono font-bold uppercase border border-[#A7D7C5]">
                  Shaxsiy
                </span>
                <span
                  className={`hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border ${
                    dbReady && realtimeConnected
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : dbReady
                      ? 'bg-sky-50 text-sky-700 border-sky-200'
                      : 'bg-amber-50 text-amber-700 border-amber-200'
                  }`}
                >
                  <Wifi className="w-3 h-3" />
                  <span>
                    {dbReady && realtimeConnected
                      ? 'Supabase • Jonli'
                      : dbReady
                      ? 'Supabase DB'
                      : 'Baza ulanmagan'}
                  </span>
                </span>
              </div>
              <p className="text-[11px] text-[#5C6478] truncate">
                {member.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {requiresAuth && session?.user?.email && (
              <span className="hidden md:inline-block text-xs font-mono text-slate-500 bg-slate-50 px-2.5 py-1.5 rounded-xl border border-slate-200">
                {session.user.email}
              </span>
            )}

            <Link
              href="/#staff-section"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl text-[#0F2942] bg-slate-100 hover:bg-slate-200 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Asosiy saytga qaytish</span>
            </Link>

            {((requiresAuth && session) || (!requiresAuth && staffUnlocked)) && (
              <button
                type="button"
                onClick={requiresAuth ? handleLogout : handleStaffLock}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-xl text-red-600 bg-red-50 hover:bg-red-100 border border-red-100 transition-colors cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Chiqish</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {dbError && (
          <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-amber-900 text-xs sm:text-sm">
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-semibold">Supabase baza ulanishi haqida eslatma</p>
              <p>{dbError}</p>
            </div>
          </div>
        )}

        {/* Employee Profile Card */}
        <section className="bg-white rounded-2xl border border-[#DDE2EF] shadow-xs overflow-hidden">
          <div className="h-1.5 w-full bg-gradient-to-r from-[#0F2942] via-[#1E3D5F] to-[#108A54]" />
          <div className="p-5 sm:p-6 flex flex-col md:flex-row gap-5 items-start md:items-center">
            <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl bg-[#F3F5FB] border border-[#DDE2EF] overflow-hidden shrink-0">
              <img
                src={member.image}
                alt={member.name}
                className="w-full h-full object-cover object-top"
              />
            </div>

            <div className="flex-1 min-w-0 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#0F2942] bg-slate-100 px-2.5 py-0.5 rounded-full">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#108A54]" />
                  <span>{isAdminCabinet ? 'Admin kabinet' : 'Shaxsiy kabinet'}</span>
                </span>
              </div>

              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold text-[#0F2942] font-display tracking-tight">
                  {member.name}
                </h1>
                <p className="text-xs sm:text-sm text-[#24356F] font-semibold mt-0.5">
                  {member.title.uz}
                </p>
                <p className="text-xs italic text-[#475569] mt-2 leading-relaxed border-l-2 border-[#108A54]/60 pl-2.5 max-w-2xl">
                  &ldquo;{member.quote.uz}&rdquo;
                </p>
              </div>

              {member.orcid && (
                <div className="flex flex-wrap items-center gap-4 pt-1 text-xs font-mono">
                  <a
                    href={`https://orcid.org/${member.orcid}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#24356F] hover:text-[#12715A] hover:underline inline-flex items-center gap-1.5"
                  >
                    <Award className="w-3.5 h-3.5 text-[#12715A]" />
                    <span>ORCID: {member.orcid}</span>
                    <ExternalLink className="w-3 h-3 text-[#8A91A3]" />
                  </a>
                </div>
              )}
            </div>

            <div className="w-full md:w-auto px-4 py-3 rounded-xl bg-[#F4F6FB] border border-[#DDE2EF] text-left md:text-right shrink-0">
              <div className="flex items-center md:justify-end gap-1.5 text-[11px] font-mono uppercase text-[#5C6478]">
                <FileText className="w-3.5 h-3.5 text-[#108A54]" />
                <span>Jami shartnomalar</span>
              </div>
              <div className="text-2xl font-extrabold text-[#0F2942] font-mono mt-1 flex items-center md:justify-end gap-2">
                {loadingContracts && (
                  <RefreshCw className="w-4 h-4 text-[#108A54] animate-spin" />
                )}
                <span>{staffContracts.length}</span>
              </div>
            </div>
          </div>
        </section>

        {/* Contracts Heading */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl sm:text-3xl font-extrabold text-[#0F2942] tracking-tight font-display">
              {isSharipovCabinet ? 'Barcha shartnomalar' : 'Xodim shartnomalari'}
            </h2>
            {!isSharipovCabinet && (
              <p className="text-xs sm:text-sm text-[#475569] mt-1 font-body">
                {isKomilaCabinet
                  ? "Barcha laboratoriya shartnomalari (admin boshqaruv kabineti — barcha o'zgarishlar real vaqtda saqlanadi)"
                  : member.id === 'mamajonova'
                  ? "Barcha laboratoriya shartnomalari (faqat o'qish rejimi — real vaqtda yangilanadi)"
                  : `Faqat ${member.name} ishtirok etgan shartnomalar ro'yxati`}
              </p>
            )}
          </div>

          {isSharipovCabinet && (
            <Link
              href="/staff/cabinet/sharipov/hisobot"
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3.5 sm:min-w-[215px] rounded-xl bg-[#108A54] hover:bg-[#0d6e43] text-white text-sm sm:text-base font-bold shadow-sm transition-colors"
            >
              <BarChart3 className="w-5 h-5" />
              <span>Hisobot</span>
            </Link>
          )}
        </div>

        {/* Filtered Contracts Board */}
        <ContractsBoard
          contracts={staffContracts}
          onStatusChange={handleStatusChange}
          onSaveEdit={canEditContract ? handleSaveEdit : undefined}
          onCreateContract={
            canCreateContract ? handleCreateContract : undefined
          }
          onDeleteContract={
            canDeleteContract ? handleDeleteContract : undefined
          }
          onUpdateTracking={isAdminCabinet ? handleUpdateTracking : undefined}
          nextTr={nextTr}
          defaultPerformers="Sharipov A.T."
          canChangeStatus={canChangeStatus}
          emptyMessage="Shartnoma topilmadi"
        />
      </main>
    </div>
  );
}
