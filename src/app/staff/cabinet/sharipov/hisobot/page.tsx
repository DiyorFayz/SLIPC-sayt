'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { LabContract } from '@/data/contractsData';
import {
  LAB_CONTRACTS_TABLE,
  fetchLabContractsFromSupabase,
  mapDbRowToLabContract,
} from '@/lib/staffContracts';
import {
  fetchUserProfile,
  isAvezSharipov,
  UserProfile,
} from '@/lib/supabaseContracts';
import {
  ArrowLeft,
  BarChart3,
  Calendar,
  CheckCircle2,
  Coins,
  FileDown,
  FileSpreadsheet,
  FileText,
  Lock,
  Printer,
  RefreshCw,
  TrendingUp,
  Wallet,
} from 'lucide-react';

const MONTH_NAMES_UZ = [
  'Yanvar',
  'Fevral',
  'Mart',
  'Aprel',
  'May',
  'Iyun',
  'Iyul',
  'Avgust',
  'Sentabr',
  'Oktabr',
  'Noyabr',
  'Dekabr',
];

function parseNumericAmount(val: string | undefined): number {
  const cleaned = (val || '').replace(/,/g, '.').replace(/[^\d.]/g, '');
  if (!cleaned) return 0;
  const num = Number(cleaned);
  return Number.isFinite(num) ? Math.round(num) : 0;
}

function parseTotalAmount(contract: LabContract): number {
  const raw = parseNumericAmount(contract.rawAmount);
  if (raw > 0) return raw;
  return parseNumericAmount(contract.amount);
}

function getPaymentBreakdown(contract: LabContract) {
  const total = parseTotalAmount(contract);
  const pct = Math.min(
    100,
    Math.max(0, Math.round(Number(contract.paymentPercent) || 0))
  );
  const paid =
    typeof contract.paidAmount === 'number' && contract.paidAmount > 0
      ? Math.min(total > 0 ? total : Math.round(contract.paidAmount), Math.round(contract.paidAmount))
      : total > 0
      ? Math.round((total * pct) / 100)
      : 0;
  const debt = total > 0 ? Math.max(0, total - paid) : 0;
  return { total, paid, debt };
}

function parseStartYearMonth(period: string): { year: number; month: number } {
  const clean = (period || '').trim();
  const dotMatch = /(\d{2})\.(\d{2})\.(\d{4})/.exec(clean);
  if (dotMatch) {
    const month = Math.min(12, Math.max(1, Number(dotMatch[2]) || 1));
    const year = Number(dotMatch[3]) || new Date().getFullYear();
    return { year, month };
  }
  const isoMatch = /(\d{4})-(\d{2})-(\d{2})/.exec(clean);
  if (isoMatch) {
    const year = Number(isoMatch[1]) || new Date().getFullYear();
    const month = Math.min(12, Math.max(1, Number(isoMatch[2]) || 1));
    return { year, month };
  }
  return { year: new Date().getFullYear(), month: 1 };
}

function formatSum(val: number): string {
  return `${Math.max(0, Math.round(val)).toLocaleString('ru-RU')} so'm`;
}

export default function SharipovReportPage() {
  const [session, setSession] = useState<Session | null>(null);
  const [authProfile, setAuthProfile] = useState<UserProfile | null>(null);
  const [authLoading, setAuthLoading] = useState(true);

  const [contracts, setContracts] = useState<LabContract[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedYear, setSelectedYear] = useState<number | 'all'>('all');
  const [selectedMonth, setSelectedMonth] = useState<number | null>(null);

  const isAuthorized = useMemo(() => {
    if (!session?.user) return false;
    return (
      isAvezSharipov(authProfile?.full_name, session.user.email) ||
      authProfile?.role === 'admin'
    );
  }, [session, authProfile]);

  const hydrateSession = useCallback(async (nextSession: Session | null) => {
    setSession(nextSession);
    if (!nextSession?.user) {
      setAuthProfile(null);
      setAuthLoading(false);
      return;
    }
    try {
      const profile = await fetchUserProfile(nextSession.user.id);
      setAuthProfile(profile);
    } catch {
      setAuthProfile(null);
    } finally {
      setAuthLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (mounted) hydrateSession(data.session ?? null);
      })
      .catch(() => {
        if (mounted) setAuthLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_e, nextSession) => {
      if (mounted) hydrateSession(nextSession ?? null);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [hydrateSession]);

  useEffect(() => {
    if (authLoading || !isAuthorized) return;
    let active = true;

    fetchLabContractsFromSupabase()
      .then((rows) => {
        if (active) setContracts(rows);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    const channel = supabase
      .channel('sharipov-report-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: LAB_CONTRACTS_TABLE },
        (payload) => {
          if (!active) return;
          if (
            (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') &&
            payload.new
          ) {
            const incoming = mapDbRowToLabContract(
              payload.new as Record<string, unknown>
            );
            setContracts((prev) => {
              const exists = prev.some((c) => c.id === incoming.id);
              return exists
                ? prev.map((c) => (c.id === incoming.id ? incoming : c))
                : [incoming, ...prev];
            });
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const deletedId = String(
              (payload.old as Record<string, unknown>).id ?? ''
            );
            if (deletedId) {
              setContracts((prev) => prev.filter((c) => c.id !== deletedId));
            }
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [authLoading, isAuthorized]);

  const currentYear = new Date().getFullYear();
  const currentMonth = new Date().getMonth() + 1;

  const yearsList = useMemo(() => {
    const set = new Set<number>([currentYear]);
    for (const c of contracts) {
      set.add(parseStartYearMonth(c.period).year);
    }
    return Array.from(set).sort((a, b) => b - a);
  }, [contracts, currentYear]);

  const yearlyStats = useMemo(() => {
    const map = new Map<
      number,
      { year: number; count: number; total: number; paid: number; debt: number }
    >();
    map.set(currentYear, {
      year: currentYear,
      count: 0,
      total: 0,
      paid: 0,
      debt: 0,
    });
    for (const c of contracts) {
      const { year } = parseStartYearMonth(c.period);
      const { total, paid, debt } = getPaymentBreakdown(c);
      const cur = map.get(year) || { year, count: 0, total: 0, paid: 0, debt: 0 };
      cur.count += 1;
      cur.total += total;
      cur.paid += paid;
      cur.debt += debt;
      map.set(year, cur);
    }
    return Array.from(map.values()).sort((a, b) => b.year - a.year);
  }, [contracts, currentYear]);

  const filteredByYear = useMemo(() => {
    if (selectedYear === 'all') return contracts;
    return contracts.filter(
      (c) => parseStartYearMonth(c.period).year === selectedYear
    );
  }, [contracts, selectedYear]);

  const summary = useMemo(() => {
    let total = 0;
    let paid = 0;
    let debt = 0;
    for (const c of filteredByYear) {
      const b = getPaymentBreakdown(c);
      total += b.total;
      paid += b.paid;
      debt += b.debt;
    }
    const pct = total > 0 ? Math.round((paid / total) * 100) : 0;
    return { count: filteredByYear.length, total, paid, debt, pct };
  }, [filteredByYear]);

  const monthlyStats = useMemo(() => {
    const rows = MONTH_NAMES_UZ.map((name, idx) => ({
      month: idx + 1,
      name,
      count: 0,
      total: 0,
      paid: 0,
      debt: 0,
    }));
    for (const c of filteredByYear) {
      const { month } = parseStartYearMonth(c.period);
      const b = getPaymentBreakdown(c);
      const row = rows[month - 1];
      if (row) {
        row.count += 1;
        row.total += b.total;
        row.paid += b.paid;
        row.debt += b.debt;
      }
    }
    return rows;
  }, [filteredByYear]);

  const selectedMonthContracts = useMemo(() => {
    if (!selectedMonth) return [];
    return filteredByYear.filter(
      (c) => parseStartYearMonth(c.period).month === selectedMonth
    );
  }, [filteredByYear, selectedMonth]);

  const handleDownloadExcel = async () => {
    const XLSX = await import('xlsx');
    const periodLabel =
      selectedYear === 'all' ? 'Barcha yillar' : `${selectedYear}-yil`;

    const wb = XLSX.utils.book_new();

    const summarySheet = XLSX.utils.aoa_to_sheet([
      ['Shartnomalar moliyaviy hisoboti', periodLabel],
      [],
      ['Shartnomalar soni', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"],
      [summary.count, summary.total, summary.paid, summary.debt, `${summary.pct}%`],
    ]);
    summarySheet['!cols'] = [
      { wch: 24 },
      { wch: 22 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, summarySheet, 'Umumiy');

    const yearlyRows = yearlyStats.map((r) => {
      const pct = r.total > 0 ? Math.round((r.paid / r.total) * 100) : 0;
      return [r.year, r.count, r.total, r.paid, r.debt, `${pct}%`];
    });
    const yearlySheet = XLSX.utils.aoa_to_sheet([
      ['Yil', 'Shartnomalar', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"],
      ...yearlyRows,
    ]);
    yearlySheet['!cols'] = [
      { wch: 10 },
      { wch: 14 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, yearlySheet, 'Yillik hisobot');

    const monthlyRows = monthlyStats.map((r) => {
      const pct = r.total > 0 ? Math.round((r.paid / r.total) * 100) : 0;
      return [r.name, r.count, r.total, r.paid, r.debt, `${pct}%`];
    });
    const monthlySheet = XLSX.utils.aoa_to_sheet([
      ['Oy', 'Shartnomalar', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"],
      ...monthlyRows,
    ]);
    monthlySheet['!cols'] = [
      { wch: 16 },
      { wch: 14 },
      { wch: 20 },
      { wch: 20 },
      { wch: 20 },
      { wch: 12 },
    ];
    XLSX.utils.book_append_sheet(wb, monthlySheet, 'Oylik hisobot');

    const statusLabelMap: Record<string, string> = {
      hali_boshlanmagan: 'Hali boshlanmagan',
      jarayonda: 'Jarayonda',
      tugallangan: 'Tugallangan',
    };
    const contractRows = filteredByYear.map((c) => {
      const b = getPaymentBreakdown(c);
      const pct = b.total > 0 ? Math.round((b.paid / b.total) * 100) : 0;
      const arrivedLabel = c.productArrived
        ? c.productArrivedDate
          ? `Kelgan (${c.productArrivedDate})`
          : 'Kelgan'
        : 'Kelmagan';
      return [
        c.tr,
        c.number,
        c.period,
        c.subject,
        c.client || '',
        c.phone || '',
        c.performers || '',
        statusLabelMap[c.status] || c.status,
        b.total,
        b.paid,
        b.debt,
        `${pct}%`,
        arrivedLabel,
        c.productId || '',
        c.analyticListNumbers || '',
        c.analyticListDate || '',
      ];
    });
    const contractsSheet = XLSX.utils.aoa_to_sheet([
      [
        '№',
        'Shartnoma raqami',
        'Muddati',
        'Mavzusi',
        'Buyurtmachi',
        'Telefon',
        'Ijrochilari',
        'Holati',
        'Jami summa',
        "To'langan",
        'Qarzdorlik',
        "To'lov %",
        'Mahsulot holati',
        'Mahsulot ID',
        'Analitik list №',
        'Analitik list sanasi',
      ],
      ...contractRows,
      [
        '',
        '',
        '',
        'JAMI:',
        '',
        '',
        '',
        `${summary.count} ta`,
        summary.total,
        summary.paid,
        summary.debt,
        `${summary.pct}%`,
        '',
        '',
        '',
        '',
      ],
    ]);
    contractsSheet['!cols'] = [
      { wch: 6 },
      { wch: 22 },
      { wch: 22 },
      { wch: 46 },
      { wch: 22 },
      { wch: 16 },
      { wch: 32 },
      { wch: 18 },
      { wch: 16 },
      { wch: 16 },
      { wch: 16 },
      { wch: 10 },
      { wch: 20 },
      { wch: 16 },
      { wch: 20 },
      { wch: 18 },
    ];
    XLSX.utils.book_append_sheet(wb, contractsSheet, 'Shartnomalar');

    XLSX.writeFile(
      wb,
      `hisobot-${selectedYear === 'all' ? 'barcha-yillar' : selectedYear}.xlsx`
    );
  };

  const handleDownloadPdf = async () => {
    const { jsPDF } = await import('jspdf');
    const autoTable = (await import('jspdf-autotable')).default;

    const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
    const periodLabel =
      selectedYear === 'all' ? 'Barcha yillar' : `${selectedYear}-yil`;

    doc.setFontSize(15);
    doc.text('Shartnomalar moliyaviy hisoboti', 40, 42);
    doc.setFontSize(10);
    doc.text(`Professor Avez Sharipov, DSc  |  Davr: ${periodLabel}`, 40, 60);

    autoTable(doc, {
      startY: 76,
      head: [['Shartnomalar', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"]],
      body: [
        [
          `${summary.count} ta`,
          formatSum(summary.total),
          formatSum(summary.paid),
          formatSum(summary.debt),
          `${summary.pct}%`,
        ],
      ],
      theme: 'grid',
      headStyles: { fillColor: [15, 41, 66] },
      styles: { fontSize: 9 },
    });

    const afterSummaryY = (doc as any).lastAutoTable?.finalY
      ? (doc as any).lastAutoTable.finalY + 20
      : 140;

    doc.setFontSize(12);
    doc.text('Yillik hisobot', 40, afterSummaryY);

    autoTable(doc, {
      startY: afterSummaryY + 8,
      head: [['Yil', 'Shartnomalar', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"]],
      body: yearlyStats.map((r) => {
        const pct = r.total > 0 ? Math.round((r.paid / r.total) * 100) : 0;
        return [
          String(r.year),
          `${r.count} ta`,
          formatSum(r.total),
          formatSum(r.paid),
          formatSum(r.debt),
          `${pct}%`,
        ];
      }),
      theme: 'grid',
      headStyles: { fillColor: [16, 138, 84] },
      styles: { fontSize: 9 },
    });

    const afterYearlyY = (doc as any).lastAutoTable?.finalY
      ? (doc as any).lastAutoTable.finalY + 20
      : 260;

    doc.setFontSize(12);
    doc.text(`Oylik hisobot (${periodLabel})`, 40, afterYearlyY);

    autoTable(doc, {
      startY: afterYearlyY + 8,
      head: [['Oy', 'Shartnomalar', 'Jami summa', "To'langan", 'Qarzdorlik', "To'lov %"]],
      body: monthlyStats.map((r) => {
        const pct = r.total > 0 ? Math.round((r.paid / r.total) * 100) : 0;
        return [
          r.name,
          `${r.count} ta`,
          formatSum(r.total),
          formatSum(r.paid),
          formatSum(r.debt),
          `${pct}%`,
        ];
      }),
      theme: 'grid',
      headStyles: { fillColor: [15, 41, 66] },
      styles: { fontSize: 9 },
    });

    const afterMonthlyY = (doc as any).lastAutoTable?.finalY
      ? (doc as any).lastAutoTable.finalY + 20
      : 420;

    if (selectedMonth) {
      const monthName = MONTH_NAMES_UZ[selectedMonth - 1];
      doc.setFontSize(12);
      doc.text(
        `${monthName} oyi shartnomalari (${selectedMonthContracts.length} ta)`,
        40,
        afterMonthlyY
      );

      autoTable(doc, {
        startY: afterMonthlyY + 8,
        head: [['№', 'Shartnoma', 'Muddati', 'Mavzusi', 'Jami summa', "To'langan", 'Qarzdorlik']],
        body:
          selectedMonthContracts.length > 0
            ? selectedMonthContracts.map((c) => {
                const b = getPaymentBreakdown(c);
                return [
                  String(c.tr),
                  c.number,
                  c.period,
                  c.subject,
                  formatSum(b.total),
                  formatSum(b.paid),
                  formatSum(b.debt),
                ];
              })
            : [['—', 'Ushbu oyda shartnomalar mavjud emas', '', '', '', '', '']],
        theme: 'grid',
        headStyles: { fillColor: [16, 138, 84] },
        styles: { fontSize: 8 },
      });
    }

    doc.save(
      `hisobot-${selectedYear === 'all' ? 'barcha-yillar' : selectedYear}${
        selectedMonth ? `-${MONTH_NAMES_UZ[selectedMonth - 1].toLowerCase()}` : ''
      }.pdf`
    );
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center">
        <RefreshCw className="w-7 h-7 text-[#0F2942] animate-spin" />
      </div>
    );
  }

  if (!session || !isAuthorized) {
    return (
      <div className="min-h-screen bg-[#F4F6FB] flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl border border-[#DDE2EF] shadow-lg p-8 text-center space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-100 text-[#0F2942] flex items-center justify-center mx-auto">
            <Lock className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-[#0F2942] font-display">
            Hisobot sahifasi himoyalangan
          </h1>
          <p className="text-sm text-[#5C6478]">
            Moliyaviy hisobotlarni ko&apos;rish uchun avval Professor Avez Sharipov
            kabinetiga kiring.
          </p>
          <Link
            href="/staff/cabinet/sharipov"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white text-xs font-semibold transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kabinetga o&apos;tish</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F4F6FB] flex flex-col">
      {/* Top Bar */}
      <header className="bg-white border-b border-[#DDE2EF] sticky top-0 z-30 shadow-xs print:hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-[#0F2942] text-white flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-[#0F2942] text-sm sm:text-base font-display truncate">
                Shartnomalar moliyaviy hisoboti
              </h1>
              <p className="text-[11px] text-[#5C6478] truncate">
                Professor Avez Sharipov, DSc • Oylik va yillik tahlil
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-[#0F2942] cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5 text-[#108A54]" />
              <span className="hidden sm:inline">Chop etish</span>
            </button>

            <Link
              href="/staff/cabinet/sharipov"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-xl bg-[#0F2942] hover:bg-[#108A54] text-white transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kabinetga qaytish</span>
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        {/* Year Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#DDE2EF] p-4 shadow-xs print:hidden">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#0F2942]">
            <Calendar className="w-4 h-4 text-[#108A54]" />
            <span>Davr bo&apos;yicha filtrlash:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedYear('all');
                setSelectedMonth(null);
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-all ${
                selectedYear === 'all'
                  ? 'bg-[#0F2942] text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              Barcha yillar
            </button>
            {yearsList.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => {
                  setSelectedYear(yr);
                  setSelectedMonth(null);
                }}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold font-mono cursor-pointer transition-all ${
                  selectedYear === yr
                    ? 'bg-[#108A54] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Summary KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-2xl border border-[#DDE2EF] p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[#5C6478]">
              <span>Shartnomalar soni</span>
              <FileText className="w-4 h-4 text-[#0F2942]" />
            </div>
            <p className="text-2xl font-extrabold text-[#0F2942] font-mono mt-2">
              {loading ? '...' : summary.count}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-[#DDE2EF] p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-[#5C6478]">
              <span>Jami shartnoma summasi</span>
              <Coins className="w-4 h-4 text-[#0F2942]" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-[#0F2942] font-mono mt-2">
              {loading ? '...' : formatSum(summary.total)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-emerald-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-emerald-700">
              <span>To&apos;langan ({summary.pct}%)</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-emerald-700 font-mono mt-2">
              {loading ? '...' : formatSum(summary.paid)}
            </p>
          </div>

          <div className="bg-white rounded-2xl border border-rose-200 p-5 shadow-xs">
            <div className="flex items-center justify-between text-xs font-mono uppercase text-rose-700">
              <span>Qolgan qarzdorlik</span>
              <Wallet className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-xl sm:text-2xl font-extrabold text-rose-700 font-mono mt-2">
              {loading ? '...' : formatSum(summary.debt)}
            </p>
          </div>
        </div>

        {/* Yearly Report Table */}
        <section className="bg-white rounded-2xl border border-[#DDE2EF] shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#DDE2EF] flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-[#108A54]" />
            <h2 className="text-base font-bold text-[#0F2942] font-display">
              Yillik hisobot
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-[11px] font-mono uppercase text-slate-600 border-b border-[#DDE2EF]">
                <tr>
                  <th className="px-4 py-3">Yil</th>
                  <th className="px-4 py-3">Shartnomalar</th>
                  <th className="px-4 py-3">Jami summa</th>
                  <th className="px-4 py-3">To&apos;langan</th>
                  <th className="px-4 py-3">Qarzdorlik</th>
                  <th className="px-4 py-3">To&apos;lov %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {yearlyStats.map((row) => {
                  const pct =
                    row.total > 0 ? Math.round((row.paid / row.total) * 100) : 0;
                  return (
                    <tr
                      key={row.year}
                      onClick={() => {
                        setSelectedYear(row.year);
                        setSelectedMonth(null);
                      }}
                      className="hover:bg-slate-50 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-mono font-bold text-[#0F2942]">
                        {row.year}
                      </td>
                      <td className="px-4 py-3 font-mono">{row.count} ta</td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F2942]">
                        {formatSum(row.total)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-emerald-700">
                        {formatSum(row.paid)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-rose-700">
                        {formatSum(row.debt)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#0F2942]">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Monthly Report Table */}
        <section className="bg-white rounded-2xl border border-[#DDE2EF] shadow-xs overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#DDE2EF] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[#108A54]" />
              <h2 className="text-base font-bold text-[#0F2942] font-display">
                Oylik hisobot ({selectedYear === 'all' ? 'Barcha yillar' : `${selectedYear}-yil`})
              </h2>
            </div>
            <span className="text-[11px] text-slate-500">
              Batafsil ko&apos;rish uchun oy ustiga bosing
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="bg-slate-50 text-[11px] font-mono uppercase text-slate-600 border-b border-[#DDE2EF]">
                <tr>
                  <th className="px-4 py-3">Oy</th>
                  <th className="px-4 py-3">Shartnomalar</th>
                  <th className="px-4 py-3">Jami summa</th>
                  <th className="px-4 py-3">To&apos;langan</th>
                  <th className="px-4 py-3">Qarzdorlik</th>
                  <th className="px-4 py-3">To&apos;lov %</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {monthlyStats.map((row) => {
                  const pct =
                    row.total > 0 ? Math.round((row.paid / row.total) * 100) : 0;
                  const isSelected = selectedMonth === row.month;
                  return (
                    <tr
                      key={row.month}
                      onClick={() =>
                        setSelectedMonth(isSelected ? null : row.month)
                      }
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-emerald-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <td className="px-4 py-3 font-semibold text-[#0F2942]">
                        {row.name}
                        {row.month === currentMonth &&
                          (selectedYear === 'all' || selectedYear === currentYear) && (
                            <span className="ml-2 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-mono font-bold">
                              Joriy oy
                            </span>
                          )}
                      </td>
                      <td className="px-4 py-3 font-mono">{row.count} ta</td>
                      <td className="px-4 py-3 font-mono font-semibold text-[#0F2942]">
                        {formatSum(row.total)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-emerald-700">
                        {formatSum(row.paid)}
                      </td>
                      <td className="px-4 py-3 font-mono font-semibold text-rose-700">
                        {formatSum(row.debt)}
                      </td>
                      <td className="px-4 py-3 font-mono font-bold text-[#0F2942]">
                        {pct}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Selected Month Contracts Drilldown */}
        {selectedMonth && (
          <section className="bg-white rounded-2xl border border-emerald-200 shadow-xs overflow-hidden">
            <div className="p-4 sm:p-5 border-b border-emerald-100 bg-emerald-50/50 flex items-center justify-between">
              <h3 className="text-sm sm:text-base font-bold text-[#0F2942]">
                {MONTH_NAMES_UZ[selectedMonth - 1]} oyi shartnomalari ({selectedMonthContracts.length} ta)
              </h3>
              <button
                type="button"
                onClick={() => setSelectedMonth(null)}
                className="text-xs font-semibold text-slate-600 hover:text-[#0F2942] cursor-pointer"
              >
                Yopish
              </button>
            </div>
            {selectedMonthContracts.length === 0 ? (
              <p className="p-6 text-center text-xs text-slate-500">
                Ushbu oyda shartnomalar mavjud emas.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {selectedMonthContracts.map((c) => {
                  const b = getPaymentBreakdown(c);
                  return (
                    <div
                      key={c.id}
                      className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
                    >
                      <div className="min-w-0">
                        <span className="font-mono font-bold text-[#0F2942] mr-2">
                          № {c.tr} • {c.number}
                        </span>
                        <span className="text-slate-500 font-mono">
                          ({c.period})
                        </span>
                        <p className="text-slate-800 font-medium mt-0.5 truncate">
                          {c.subject}
                        </p>
                      </div>
                      <div className="flex items-center gap-4 font-mono shrink-0">
                        <span className="text-[#0F2942] font-semibold">
                          {formatSum(b.total)}
                        </span>
                        <span className="text-emerald-700 font-semibold">
                          +{formatSum(b.paid)}
                        </span>
                        <span className="text-rose-700 font-semibold">
                          -{formatSum(b.debt)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
        {/* Download Buttons at Bottom */}
        <div className="flex flex-wrap items-center justify-end gap-3 pt-2 print:hidden">
          <button
            type="button"
            onClick={handleDownloadExcel}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <FileSpreadsheet className="w-4 h-4" />
            <span>Excel hisobot yuklab olish</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadPdf}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F2942] hover:bg-[#173a5e] text-white text-xs sm:text-sm font-semibold shadow-sm transition-colors cursor-pointer"
          >
            <FileDown className="w-4 h-4" />
            <span>PDF hisobot yuklab olish</span>
          </button>
        </div>
      </main>
    </div>
  );
}
