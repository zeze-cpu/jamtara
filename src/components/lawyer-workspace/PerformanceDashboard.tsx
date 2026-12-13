import React from 'react';
import { Activity, BriefcaseBusiness, CalendarDays, ChartNoAxesColumnIncreasing, Clock3, Download, FileText, Gavel, Plus, Scale, Sparkles } from 'lucide-react';
import type { CourtHearing, LegalCase, LegalDraft, TeamPerformanceReport, WorkLog } from '../../types/office';

interface PerformanceDashboardProps {
  isHead: boolean;
  reportStart: string;
  reportEnd: string;
  setReportStart: React.Dispatch<React.SetStateAction<string>>;
  setReportEnd: React.Dispatch<React.SetStateAction<string>>;
  reportScope: 'workspace' | 'team';
  setReportScope: React.Dispatch<React.SetStateAction<'workspace' | 'team'>>;
  teamReport: TeamPerformanceReport | null;
  teamReportLoading: boolean;
  teamReportError: string;
  cases: LegalCase[];
  activeWorkspaceCaseCount: number;
  completedCaseCount: number;
  periodDocuments: LegalDraft[];
  periodHearings: CourtHearing[];
  periodWorkLogs: WorkLog[];
  periodTotalHours: number;
  periodBillableHours: number;
  onExportCsv: () => void;
  exportDisabled: boolean;
  onCreateLogClick: () => void;
  showCreateLog: boolean;
}

const panel = 'rounded-2xl border border-[#C99132]/50 bg-[#0C1B2D] shadow-[0_16px_36px_rgba(1,8,18,.24)]';
const numberFormat = new Intl.NumberFormat('id-ID');

const dateInputValue = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const formatShortDate = (value: string) => {
  if (!value) return '—';
  return new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${value.slice(0, 10)}T00:00:00`));
};
const formatDateTime = (value: string) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value.slice(0, 16) : new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(date);
};

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = (props) => {
  const isTeam = props.isHead && props.reportScope === 'team';
  const report = isTeam ? props.teamReport : null;
  const metrics = isTeam
    ? report ? [
        { label: 'Total perkara', value: report.totals.activeCases + report.totals.completedCases, note: 'Seluruh ruang kerja', icon: BriefcaseBusiness, color: 'text-[#F3BD4F]' },
        { label: 'Perkara selesai', value: report.totals.completedCases, note: 'Status saat ini', icon: Gavel, color: 'text-emerald-400' },
        { label: 'Dokumen diperbarui', value: report.totals.documentCount, note: 'Dalam periode', icon: FileText, color: 'text-sky-400' },
        { label: 'Sidang dijadwalkan', value: report.totals.hearingCount, note: 'Dalam periode', icon: CalendarDays, color: 'text-violet-400' },
      ] : [
        { label: 'Total perkara', value: '—', note: 'Data tim', icon: BriefcaseBusiness, color: 'text-[#F3BD4F]' },
        { label: 'Perkara selesai', value: '—', note: 'Data tim', icon: Gavel, color: 'text-emerald-400' },
        { label: 'Dokumen diperbarui', value: '—', note: 'Dalam periode', icon: FileText, color: 'text-sky-400' },
        { label: 'Sidang dijadwalkan', value: '—', note: 'Dalam periode', icon: CalendarDays, color: 'text-violet-400' },
      ]
    : [
        { label: 'Total perkara', value: props.activeWorkspaceCaseCount + props.completedCaseCount, note: 'Ruang kerja aktif', icon: BriefcaseBusiness, color: 'text-[#F3BD4F]' },
        { label: 'Perkara selesai', value: props.completedCaseCount, note: 'Status saat ini', icon: Gavel, color: 'text-emerald-400' },
        { label: 'Dokumen diperbarui', value: props.periodDocuments.length, note: 'Dalam periode', icon: FileText, color: 'text-sky-400' },
        { label: 'Jam kerja tercatat', value: props.periodTotalHours, note: 'Dalam periode', icon: Clock3, color: 'text-violet-400' },
      ];

  const categories = isTeam
    ? (report?.rows ?? []).map((row) => ({ label: row.advocateName, value: row.activeCases + row.completedCases }))
    : props.cases.reduce<Array<{ label: string; value: number }>>((items, item) => {
        const found = items.find((category) => category.label === item.category);
        if (found) found.value += 1;
        else items.push({ label: item.category || 'Lainnya', value: 1 });
        return items;
      }, []);
  const categoryTotal = categories.reduce((total, item) => total + item.value, 0);
  let runningPercent = 0;
  const categoryColors = ['#327FF0', '#F1B93E', '#22B881', '#8A48E9', '#8491A3', '#E56D72'];
  const donutStyle = categoryTotal
    ? { background: `conic-gradient(${categories.map((item, index) => {
        const start = runningPercent;
        runningPercent += (item.value / categoryTotal) * 100;
        return `${categoryColors[index % categoryColors.length]} ${start}% ${runningPercent}%`;
      }).join(', ')})` }
    : { background: 'conic-gradient(#304054 0% 100%)' };

  const months: Array<{ key: string; label: string; logs: number; hearings: number }> = [];
  if (props.reportStart && props.reportEnd && props.reportStart <= props.reportEnd) {
    const cursor = new Date(`${props.reportStart.slice(0, 7)}-01T00:00:00`);
    const end = new Date(`${props.reportEnd.slice(0, 10)}T00:00:00`);
    while (cursor <= end && months.length < 13) {
      const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}`;
      months.push({
        key,
        label: new Intl.DateTimeFormat('id-ID', { month: 'short' }).format(cursor),
        logs: props.periodWorkLogs.filter((item) => item.date?.slice(0, 7) === key).length,
        hearings: props.periodHearings.filter((item) => item.hearingDate?.slice(0, 7) === key).length,
      });
      cursor.setMonth(cursor.getMonth() + 1);
    }
  }
  const maxActivity = Math.max(1, ...months.flatMap((month) => [month.logs, month.hearings]));
  const recent = isTeam ? [] : [
    ...props.periodDocuments.map((item) => ({ key: `doc-${item.id}`, label: item.title, detail: `${item.authorName} · ${item.docType}`, date: item.updatedAt, icon: FileText, color: 'bg-sky-500/15 text-sky-300' })),
    ...props.periodHearings.map((item) => ({ key: `hearing-${item.id}`, label: item.agenda, detail: `${item.caseNumber} · ${formatShortDate(item.hearingDate)}`, date: item.createdAt, icon: CalendarDays, color: 'bg-amber-400/15 text-amber-300' })),
    ...props.periodWorkLogs.map((item) => ({ key: `log-${item.id}`, label: item.activity, detail: `${item.authorName} · ${item.hours} jam`, date: `${item.date}T12:00:00`, icon: Activity, color: 'bg-emerald-500/15 text-emerald-300' })),
  ].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4);
  const completedRate = props.activeWorkspaceCaseCount + props.completedCaseCount
    ? Math.round((props.completedCaseCount / (props.activeWorkspaceCaseCount + props.completedCaseCount)) * 100)
    : 0;

  const setQuickRange = (days: number) => {
    const end = new Date();
    const start = new Date(end);
    start.setDate(start.getDate() - days + 1);
    props.setReportEnd(dateInputValue(end));
    props.setReportStart(dateInputValue(start));
  };

  return (
    <section className={`${panel} overflow-hidden text-white`}>
      <header className="relative flex flex-col gap-5 overflow-hidden border-b border-white/10 bg-[radial-gradient(ellipse_at_90%_0%,rgba(221,169,74,.24),transparent_35%),linear-gradient(105deg,#101F32,#0A1728_62%,#10223A)] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-7">
        <div className="pointer-events-none absolute -right-8 -top-20 h-48 w-72 rotate-[-12deg] rounded-full border border-[#E6B651]/15 bg-[#E6B651]/[0.04] blur-sm" />
        <div className="relative flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-[#D9A53E]/50 bg-[#D9A53E]/10 text-[#F2BD50] shadow-[0_0_25px_rgba(226,177,75,.1)]"><ChartNoAxesColumnIncreasing className="h-8 w-8" /></div>
          <div>
            <h2 className="mt-1 font-serif-legal text-2xl font-semibold sm:text-3xl">Laporan <span className="text-[#E5B84F]">Kinerja</span></h2>
          </div>
        </div>
        <div className="relative flex flex-wrap items-center gap-2">
          {props.isHead && <select aria-label="Cakupan laporan" value={props.reportScope} onChange={(event) => props.setReportScope(event.target.value as 'workspace' | 'team')} className="min-h-10 rounded-lg border border-white/15 bg-[#0A1728] px-3 text-xs text-white outline-none focus:border-[#D4A039]"><option value="workspace">Ruang kerja aktif</option><option value="team">Seluruh tim</option></select>}
          <label className="flex min-h-10 items-center gap-2 rounded-lg border border-white/20 bg-[#071426]/80 px-3 text-xs text-white"><CalendarDays className="h-4 w-4 text-[#E7B74A]" /><input aria-label="Tanggal mulai" type="date" value={props.reportStart} max={props.reportEnd || undefined} onChange={(event) => props.setReportStart(event.target.value)} className="w-[118px] bg-transparent text-xs outline-none [color-scheme:dark]" /><span className="text-white/40">–</span><input aria-label="Tanggal akhir" type="date" value={props.reportEnd} min={props.reportStart || undefined} onChange={(event) => props.setReportEnd(event.target.value)} className="w-[118px] bg-transparent text-xs outline-none [color-scheme:dark]" /></label>
          {[['7H', 7], ['30H', 30], ['90H', 90], ['1T', 365]].map(([label, days]) => <button key={label} type="button" onClick={() => setQuickRange(Number(days))} className="min-h-10 rounded-lg border border-[#D4A039]/40 bg-[#0B192B] px-3 text-xs font-semibold text-[#DCE3EC] transition hover:border-[#E6B651] hover:bg-[#E6B651] hover:text-[#101A26]">{label}</button>)}
          <button type="button" onClick={props.onExportCsv} disabled={props.exportDisabled} className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-white/20 bg-[#0B192B] px-3 text-xs font-semibold text-white/80 transition hover:border-[#E6B651] disabled:opacity-40"><Download className="h-3.5 w-3.5" />Ekspor</button>
          {props.showCreateLog && <button type="button" onClick={props.onCreateLogClick} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-[#E5B347] px-3 text-xs font-bold text-[#101A26] transition hover:bg-[#F0C96A]"><Plus className="h-4 w-4" />Catat Aktivitas</button>}
        </div>
      </header>

      {props.reportStart && props.reportEnd && props.reportStart > props.reportEnd && <p className="mx-5 mt-4 rounded-lg border border-rose-400/30 bg-rose-500/10 p-3 text-xs text-rose-200">Tanggal mulai harus sebelum atau sama dengan tanggal selesai.</p>}
      <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-4 sm:p-5">
        {metrics.map(({ label, value, note, icon: Icon, color }) => <article key={label} className="rounded-xl border border-[#D4A039]/40 bg-[linear-gradient(145deg,rgba(20,39,61,.96),rgba(9,23,39,.96))] p-3.5 sm:p-4"><div className="flex items-center gap-3"><span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.06] ${color}`}><Icon className="h-5 w-5" /></span><div className="min-w-0"><p className="truncate text-[10px] text-white/55 sm:text-xs">{label}</p><p className="mt-0.5 font-serif-legal text-2xl font-semibold tabular-nums sm:text-3xl">{typeof value === 'number' ? numberFormat.format(value) : value}</p></div></div><p className="mt-2 text-[10px] text-white/40">{note}</p></article>)}
      </div>

      {(props.teamReportLoading || props.teamReportError) && isTeam ? <div className="mx-5 mb-5 rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/65">{props.teamReportLoading ? 'Memuat laporan tim…' : props.teamReportError}</div> : null}

      <div className="grid gap-3 px-4 pb-4 sm:px-5 sm:pb-5 xl:grid-cols-[1.55fr_1fr]">
        <article className={`${panel} p-4 sm:p-5`}>
          <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><ChartNoAxesColumnIncreasing className="h-4 w-4 text-[#E6B651]" />{isTeam ? 'Kinerja Advokat' : 'Aktivitas Bulanan'}</h3><div className="flex gap-3 text-[10px] text-white/65">{isTeam ? <><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#327FF0]" />Aktif</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#F1B93E]" />Selesai</span></> : <><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#327FF0]" />Log kerja</span><span className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm bg-[#F1B93E]" />Sidang</span></>}</div></div>
          {isTeam ? report ? <div className="mt-5 space-y-3">{report.rows.length ? report.rows.slice(0, 6).map((row) => { const peak = Math.max(1, ...report.rows.map((entry) => entry.activeCases + entry.completedCases)); return <div key={`${row.advocateName}-${row.advocateTitle}`}><div className="mb-1 flex justify-between gap-3 text-[11px]"><span className="truncate text-white/75">{row.advocateName}</span><span className="tabular-nums text-white/55">{row.activeCases + row.completedCases} perkara</span></div><div className="flex h-3 overflow-hidden rounded-full bg-white/[0.07]"><div className="bg-[#327FF0]" style={{ width: `${(row.activeCases / peak) * 100}%` }} /><div className="bg-[#F1B93E]" style={{ width: `${(row.completedCases / peak) * 100}%` }} /></div></div> }) : <p className="py-8 text-center text-xs text-white/45">Belum ada data advokat.</p>}</div> : <div className="grid h-36 place-items-center text-xs text-white/45">{props.teamReportLoading ? 'Memuat data tim…' : 'Data tim belum tersedia.'}</div> : <div className="mt-4">{months.length ? <div className="grid grid-cols-[28px_1fr] gap-2"><div className="flex h-36 flex-col justify-between pb-5 text-[9px] text-white/40">{[maxActivity, Math.ceil(maxActivity / 2), 0].map((value, index) => <span key={`${value}-${index}`}>{value}</span>)}</div><div className="relative grid h-36 grid-cols-[repeat(var(--month-count),minmax(22px,1fr))] items-end gap-2 pb-5 [--month-count:6]" style={{ gridTemplateColumns: `repeat(${months.length}, minmax(22px, 1fr))` }}><div className="pointer-events-none absolute inset-x-0 top-0 bottom-5 flex flex-col justify-between">{[0, 1, 2].map((line) => <div key={line} className="border-t border-white/[0.08]" />)}</div>{months.map((month) => <div key={month.key} className="relative flex h-full flex-col items-center justify-end"><div className="flex h-[calc(100%-16px)] w-full items-end justify-center gap-1">{[[month.logs, '#327FF0'], [month.hearings, '#F1B93E']].map(([value, color], index) => <div key={index} title={`${month.label}: ${value}`} className="w-3 rounded-t-sm sm:w-5" style={{ height: `${value ? Math.max(5, (Number(value) / maxActivity) * 100) : 0}%`, backgroundColor: String(color) }} />)}</div><span className="absolute bottom-0 text-[9px] text-white/45">{month.label}</span></div>)}</div></div> : <div className="grid h-36 place-items-center text-xs text-white/45">Pilih rentang tanggal yang valid untuk melihat aktivitas.</div>}</div>}
          <div className="mt-3 flex items-center justify-between border-t border-white/[0.08] pt-3 text-[10px] text-white/45"><span>Periode {formatShortDate(props.reportStart)} – {formatShortDate(props.reportEnd)}</span>{!isTeam && <span>{props.periodWorkLogs.length} log · {props.periodHearings.length} sidang</span>}</div>
        </article>

        <article className={`${panel} p-4 sm:p-5`}>
          <h3 className="flex items-center gap-2 text-sm font-semibold"><Scale className="h-4 w-4 text-[#E6B651]" />{isTeam ? 'Kontribusi Tim' : 'Jenis Perkara'}</h3>
          <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
            <div className="relative h-32 w-32 shrink-0 rounded-full" style={donutStyle}><div className="absolute inset-[22%] grid place-content-center rounded-full bg-[#0C1B2D] text-center"><strong className="font-serif-legal text-xl">{categoryTotal}</strong><span className="text-[9px] text-white/50">{isTeam ? 'Perkara' : 'Total'}</span></div></div>
            <ul className="w-full space-y-2">{categories.length ? categories.slice(0, 5).map((item, index) => <li key={item.label} className="flex items-center gap-2 text-[10px]"><span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: categoryColors[index % categoryColors.length] }} /><span className="min-w-0 flex-1 truncate text-white/70">{item.label}</span><span className="font-semibold tabular-nums text-white/85">{categoryTotal ? Math.round(item.value / categoryTotal * 100) : 0}%</span></li>) : <li className="text-xs text-white/45">Belum ada data perkara.</li>}</ul>
          </div>
        </article>
      </div>

      <div className="grid gap-3 px-4 pb-5 sm:px-5 xl:grid-cols-[1fr_1.25fr]">
        <article className={`${panel} p-4 sm:p-5`}>
          <div className="flex items-center justify-between gap-3"><h3 className="flex items-center gap-2 text-sm font-semibold"><Sparkles className="h-4 w-4 text-[#E6B651]" />Aktivitas Terbaru</h3><span className="text-[10px] text-white/40">{recent.length} aktivitas</span></div>
          {recent.length ? <ul className="mt-3 divide-y divide-white/[0.08]">{recent.slice(0, 3).map((item) => { const Icon = item.icon; return <li key={item.key} className="flex gap-2.5 py-2.5"><span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${item.color}`}><Icon className="h-3.5 w-3.5" /></span><div className="min-w-0 flex-1"><p className="line-clamp-1 text-[11px] font-medium text-white/85">{item.label}</p><p className="mt-0.5 line-clamp-1 text-[9px] text-white/45">{item.detail}</p></div><time className="shrink-0 text-[9px] text-white/40">{formatDateTime(item.date)}</time></li>})}</ul> : <p className="mt-4 rounded-lg bg-white/[0.03] p-4 text-center text-xs text-white/45">{isTeam ? 'Pilih cakupan ruang kerja untuk melihat detail aktivitas.' : 'Belum ada aktivitas pada periode ini.'}</p>}
        </article>
        <article className={`${panel} overflow-hidden`}>
          <div className="flex items-center justify-between gap-3 px-4 py-4 sm:px-5"><h3 className="flex items-center gap-2 text-sm font-semibold"><BriefcaseBusiness className="h-4 w-4 text-[#E6B651]" />{isTeam ? 'Ringkasan Kinerja Advokat' : 'Ringkasan Kinerja'}</h3><button type="button" onClick={props.onExportCsv} disabled={props.exportDisabled} className="rounded-lg border border-[#D4A039]/40 px-3 py-1.5 text-[10px] font-semibold text-[#F1C461] transition hover:bg-[#D4A039]/10 disabled:opacity-40">Ekspor CSV</button></div>
          {isTeam && report ? <div className="overflow-x-auto"><table className="min-w-[520px] w-full text-left text-[10px]"><thead className="bg-white/[0.045] text-white/45"><tr><th className="px-4 py-2.5 font-medium">Advokat</th><th className="px-3 py-2.5 text-right font-medium">Aktif</th><th className="px-3 py-2.5 text-right font-medium">Selesai</th><th className="px-3 py-2.5 text-right font-medium">Dokumen</th><th className="px-3 py-2.5 text-right font-medium">Jam</th></tr></thead><tbody className="divide-y divide-white/[0.07]">{report.rows.map((row) => <tr key={`${row.advocateName}-${row.advocateTitle}`}><td className="px-4 py-2.5"><span className="font-semibold text-white/85">{row.advocateName}</span><span className="ml-1 text-white/40">{row.advocateTitle}</span></td><td className="px-3 py-2.5 text-right tabular-nums">{row.activeCases}</td><td className="px-3 py-2.5 text-right tabular-nums">{row.completedCases}</td><td className="px-3 py-2.5 text-right tabular-nums">{row.documentCount}</td><td className="px-3 py-2.5 text-right tabular-nums">{row.totalHours}</td></tr>)}</tbody></table></div> : <div className="grid grid-cols-2 gap-px bg-white/[0.08] sm:grid-cols-4">{[['Tingkat penyelesaian', `${completedRate}%`], ['Dokumen', props.periodDocuments.length], ['Sidang', props.periodHearings.length], ['Jam billable', props.periodBillableHours]].map(([label, value]) => <div key={String(label)} className="bg-[#0C1B2D] px-4 py-3"><p className="text-[9px] text-white/45">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums text-emerald-300">{value}</p></div>)}</div>}
        </article>
      </div>
    </section>
  );
};
