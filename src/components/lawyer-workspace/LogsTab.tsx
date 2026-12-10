import React from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import type { CourtHearing, LegalDraft, TeamPerformanceReport, WorkLog } from '../../types/office';
import { formatCaseDate } from './helpers';

interface LogsTabProps {
  isHead: boolean;
  reportStart: string;
  setReportStart: React.Dispatch<React.SetStateAction<string>>;
  reportEnd: string;
  setReportEnd: React.Dispatch<React.SetStateAction<string>>;
  reportScope: 'workspace' | 'team';
  setReportScope: React.Dispatch<React.SetStateAction<'workspace' | 'team'>>;
  reportCaseFilter: string;
  setReportCaseFilter: React.Dispatch<React.SetStateAction<string>>;
  reportAuthorFilter: string;
  setReportAuthorFilter: React.Dispatch<React.SetStateAction<string>>;
  reportCaseOptions: string[];
  reportAuthorOptions: string[];
  teamReport: TeamPerformanceReport | null;
  teamReportLoading: boolean;
  teamReportError: string;
  activeWorkspaceCaseCount: number;
  completedCaseCount: number;
  periodDocuments: LegalDraft[];
  periodHearings: CourtHearing[];
  periodWorkLogs: WorkLog[];
  periodTotalHours: number;
  periodBillableHours: number;
  periodInternalHours: number;
  filteredPeriodWorkLogs: WorkLog[];
  logCaseNum: string;
  setLogCaseNum: React.Dispatch<React.SetStateAction<string>>;
  logHours: string;
  setLogHours: React.Dispatch<React.SetStateAction<string>>;
  logBillable: boolean;
  setLogBillable: React.Dispatch<React.SetStateAction<boolean>>;
  logActivity: string;
  setLogActivity: React.Dispatch<React.SetStateAction<string>>;
  savingLog: boolean;
  onExportCsv: () => void;
  onCreateLog: (event: React.FormEvent) => void;
}

export const LogsTab: React.FC<LogsTabProps> = ({
  isHead,
  reportStart,
  setReportStart,
  reportEnd,
  setReportEnd,
  reportScope,
  setReportScope,
  reportCaseFilter,
  setReportCaseFilter,
  reportAuthorFilter,
  setReportAuthorFilter,
  reportCaseOptions,
  reportAuthorOptions,
  teamReport,
  teamReportLoading,
  teamReportError,
  activeWorkspaceCaseCount,
  completedCaseCount,
  periodDocuments,
  periodHearings,
  periodWorkLogs,
  periodTotalHours,
  periodBillableHours,
  periodInternalHours,
  filteredPeriodWorkLogs,
  logCaseNum,
  setLogCaseNum,
  logHours,
  setLogHours,
  logBillable,
  setLogBillable,
  logActivity,
  setLogActivity,
  savingLog,
  onExportCsv,
  onCreateLog,
}) => (
  <div className="space-y-5">
    <section className="rounded-2xl border border-[#D4A039]/30 bg-[#FAF8F2] p-4 sm:p-5">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#A27A2B]">Laporan Kinerja</p>
          <h2 className="mt-1 font-serif-legal text-xl font-semibold text-[#0F1F38]">Performa kerja hukum</h2>
          <p className="mt-1 text-xs text-slate-500">
            Periode terpilih: <span className="font-semibold text-slate-700">{formatCaseDate(reportStart)}—{formatCaseDate(reportEnd)}</span>
          </p>
        </div>
        <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          {isHead && (
            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Cakupan
              <select
                value={reportScope}
                onChange={(e) => setReportScope(e.target.value as 'workspace' | 'team')}
                className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40"
              >
                <option value="workspace">Ruang kerja aktif</option>
                <option value="team">Seluruh tim</option>
              </select>
            </label>
          )}
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Dari
            <input type="date" value={reportStart} max={reportEnd || undefined} onChange={(e) => setReportStart(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
          </label>
          <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
            Sampai
            <input type="date" value={reportEnd} min={reportStart || undefined} onChange={(e) => setReportEnd(e.target.value)} className="mt-1 block min-h-10 w-full rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-[#0F1F38] focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
          </label>
          <button type="button" onClick={onExportCsv} disabled={(!!reportStart && !!reportEnd && reportStart > reportEnd) || (isHead && reportScope === 'team' && (teamReportLoading || !!teamReportError || !teamReport))} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-[#D4A039]/50 bg-white px-3 text-xs font-bold text-[#0F1F38] transition hover:bg-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-50">
            <Download className="h-4 w-4" /> Ekspor CSV
          </button>
        </div>
      </div>
      {reportStart && reportEnd && reportStart > reportEnd && (
        <p className="mt-3 text-xs font-semibold text-red-700">Tanggal mulai harus sebelum atau sama dengan tanggal selesai.</p>
      )}

      {isHead && reportScope === 'team' ? (
        teamReportLoading ? (
          <div className="mt-5 rounded-xl border border-[#E2DAC6] bg-white p-8 text-center text-sm text-slate-500">Memuat laporan agregat tim…</div>
        ) : teamReportError ? (
          <div className="mt-5 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"><AlertTriangle className="h-4 w-4 shrink-0" />{teamReportError}</div>
        ) : teamReport ? (
          <>
            <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
              {[
                ['Perkara aktif', teamReport.totals.activeCases, 'Snapshot saat ini'],
                ['Perkara selesai', teamReport.totals.completedCases, 'Snapshot saat ini'],
                ['Dokumen diperbarui', teamReport.totals.documentCount, 'Dalam periode'],
                ['Sidang dijadwalkan', teamReport.totals.hearingCount, 'Dalam periode'],
              ].map(([label, value, period]) => (
                <article key={String(label)} className="rounded-xl border border-[#E2DAC6] bg-white p-3">
                  <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{period}</p>
                  <p className="mt-1 font-serif-legal text-2xl font-semibold tabular-nums text-[#0F1F38]">{value}</p>
                  <p className="mt-1 text-[11px] text-slate-600">{label}</p>
                </article>
              ))}
            </div>
            <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
              {[
                ['Log kerja', teamReport.totals.workLogCount],
                ['Total jam', teamReport.totals.totalHours],
                ['Jam billable', teamReport.totals.billableHours],
                ['Jam internal', teamReport.totals.internalHours],
              ].map(([label, value]) => (
                <div key={String(label)} className="rounded-lg bg-[#0F1F38] px-3 py-3 text-white">
                  <p className="text-[9px] font-semibold uppercase tracking-wider text-white/45">Dalam periode</p>
                  <p className="mt-1 text-[10px] text-white/55">{label}</p>
                  <p className="mt-1 text-lg font-semibold tabular-nums text-[#E5BD69]">{value}</p>
                </div>
              ))}
            </div>
            {teamReport.rows.length === 0 ? (
              <div className="mt-5 rounded-xl border border-dashed border-[#D8D1BE] bg-white p-8 text-center text-sm text-slate-500">Tidak ada data ruang kerja pada laporan ini.</div>
            ) : (
              <div className="mt-5 overflow-x-auto rounded-xl border border-[#E2DAC6] bg-white">
                <table className="min-w-[760px] w-full text-left text-xs">
                  <thead className="border-b border-[#E2DAC6] bg-[#FCFBF7] text-[10px] uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="px-3 py-3">Advokat</th><th className="px-3 py-3 text-right">Aktif</th><th className="px-3 py-3 text-right">Selesai</th><th className="px-3 py-3 text-right">Dokumen</th><th className="px-3 py-3 text-right">Sidang</th><th className="px-3 py-3 text-right">Log</th><th className="px-3 py-3 text-right">Total Jam</th><th className="px-3 py-3 text-right">Billable</th><th className="px-3 py-3 text-right">Internal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0EAD9]">
                    {teamReport.rows.map((row) => (
                      <tr key={`${row.advocateName}-${row.advocateTitle}`} className="hover:bg-[#FCFBF8]">
                        <td className="px-3 py-3"><p className="font-semibold text-[#0F1F38]">{row.advocateName}</p><p className="mt-0.5 text-[10px] text-slate-400">{row.advocateTitle}</p></td>
                        <td className="px-3 py-3 text-right tabular-nums">{row.activeCases}</td><td className="px-3 py-3 text-right tabular-nums">{row.completedCases}</td><td className="px-3 py-3 text-right tabular-nums">{row.documentCount}</td><td className="px-3 py-3 text-right tabular-nums">{row.hearingCount}</td><td className="px-3 py-3 text-right tabular-nums">{row.workLogCount}</td><td className="px-3 py-3 text-right font-semibold tabular-nums">{row.totalHours}</td><td className="px-3 py-3 text-right tabular-nums">{row.billableHours}</td><td className="px-3 py-3 text-right tabular-nums">{row.internalHours}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        ) : null
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2 lg:grid-cols-4">
            {[
              ['Perkara aktif', activeWorkspaceCaseCount, 'Snapshot saat ini'],
              ['Perkara selesai', completedCaseCount, 'Snapshot saat ini'],
              ['Dokumen diperbarui', periodDocuments.length, 'Dalam periode'],
              ['Sidang dijadwalkan', periodHearings.length, 'Dalam periode'],
            ].map(([label, value, period]) => (
              <article key={String(label)} className="rounded-xl border border-[#E2DAC6] bg-white p-3">
                <p className="text-[9px] font-bold uppercase tracking-wider text-slate-400">{period}</p>
                <p className="mt-1 font-serif-legal text-2xl font-semibold tabular-nums text-[#0F1F38]">{value}</p>
                <p className="mt-1 text-[11px] text-slate-600">{label}</p>
              </article>
            ))}
          </div>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              ['Jumlah log', periodWorkLogs.length],
              ['Total jam', periodTotalHours],
              ['Jam billable', periodBillableHours],
              ['Jam internal', periodInternalHours],
            ].map(([label, value]) => (
              <div key={String(label)} className="rounded-lg bg-[#0F1F38] px-3 py-3 text-white">
                <p className="text-[9px] font-semibold uppercase tracking-wider text-white/45">Dalam periode</p>
                <p className="mt-1 text-[10px] text-white/55">{label}</p>
                <p className="mt-1 text-lg font-semibold tabular-nums text-[#E5BD69]">{value}</p>
              </div>
            ))}
          </div>
        </>
      )}
    </section>

    {(!isHead || reportScope === 'workspace') && (
      <div className="grid gap-5 xl:grid-cols-12 items-start">
        <form onSubmit={onCreateLog} className="xl:col-span-4 rounded-2xl bg-white border border-[#E2DAC6] p-5 space-y-4 shadow-xs">
          <div>
            <h2 className="font-serif-legal text-xl font-semibold text-[#0F1F38]">Form Log Aktivitas &amp; Jam Kerja</h2>
            <p className="text-xs text-slate-500 mt-0.5">Catat durasi penanganan perkara dan jam tagihan klien.</p>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Nomor Perkara Terkait</label>
            <input type="text" value={logCaseNum} onChange={(e) => setLogCaseNum(e.target.value)} placeholder="cth: 142/Pid.B/2026" className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-[#D4A039]/40" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Durasi (Jam)</label>
              <input type="number" step="0.5" min="0.5" value={logHours} onChange={(e) => setLogHours(e.target.value)} className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none" />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"><input type="checkbox" checked={logBillable} onChange={(e) => setLogBillable(e.target.checked)} className="accent-[#0F1F38]" />Billable Klien</label>
            </div>
          </div>
          <div>
            <label className="block text-[11px] font-semibold uppercase tracking-wider text-slate-600 mb-1">Uraian Pekerjaan *</label>
            <textarea rows={3} required value={logActivity} onChange={(e) => setLogActivity(e.target.value)} placeholder="cth: Menghadiri sidang pembuktian saksi..." className="w-full rounded-xl border border-[#D8D1BE] bg-[#FAF8F3] px-3 py-2 text-xs focus:outline-none" />
          </div>
          <button type="submit" disabled={savingLog} className="w-full rounded-xl bg-[#0F1F38] hover:bg-[#19325A] text-white py-2.5 text-xs font-semibold cursor-pointer disabled:cursor-wait disabled:opacity-60">{savingLog ? 'Menyimpan...' : 'Catat Aktivitas Kerja'}</button>
        </form>

        <div className="xl:col-span-8 space-y-4">
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={reportCaseFilter} onChange={(e) => setReportCaseFilter(e.target.value)} className="min-h-10 rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-slate-700">
              <option value="">Semua nomor perkara</option>
              {reportCaseOptions.map((caseNumber) => <option key={caseNumber} value={caseNumber}>{caseNumber}</option>)}
            </select>
            <select value={reportAuthorFilter} onChange={(e) => setReportAuthorFilter(e.target.value)} className="min-h-10 rounded-lg border border-[#D8D1BE] bg-white px-3 text-xs text-slate-700">
              <option value="">Semua penulis log</option>
              {reportAuthorOptions.map((author) => <option key={author} value={author}>{author}</option>)}
            </select>
          </div>
          <div className="rounded-2xl bg-white border border-[#E2DAC6] overflow-hidden shadow-xs">
            <div className="overflow-x-auto">
              <table className="min-w-[620px] w-full text-left text-xs">
                <thead className="bg-[#FAF8F2] border-b border-[#E2DAC6] text-slate-600 uppercase text-[11px]">
                  <tr><th className="px-4 py-3">Tanggal</th><th className="px-4 py-3">Perkara</th><th className="px-4 py-3">Uraian Aktivitas</th><th className="px-4 py-3 text-right">Durasi</th></tr>
                </thead>
                <tbody className="divide-y divide-[#F0EAD9]">
                  {filteredPeriodWorkLogs.length === 0 ? (
                    <tr><td colSpan={4} className="px-4 py-8 text-center text-slate-500">{periodWorkLogs.length === 0 ? 'Tidak ada catatan aktivitas pada periode ini.' : 'Tidak ada aktivitas yang cocok dengan filter.'}</td></tr>
                  ) : filteredPeriodWorkLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-[#FCFBF8]">
                      <td className="px-4 py-3 font-mono-code whitespace-nowrap text-slate-600">{log.date}</td>
                      <td className="px-4 py-3 font-mono-code text-[#0F1F38]">{log.caseNumber}</td>
                      <td className="px-4 py-3 text-slate-700"><div>{log.activity}</div><div className="text-[11px] text-slate-400 mt-0.5">{log.authorName} • {log.billable ? 'Billable' : 'Internal'}</div></td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-[#0F1F38] whitespace-nowrap">{log.hours} jam</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <div className="rounded-xl border border-[#E2DAC6] bg-white p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Dokumen diperbarui</p>
              {periodDocuments.length === 0 ? <p className="mt-2 text-xs text-slate-500">Tidak ada pembaruan dokumen.</p> : (
                <ul className="mt-2 space-y-2">{periodDocuments.slice(0, 5).map((draft) => <li key={draft.id} className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-700">{draft.title}</span><span className="shrink-0 text-slate-400">{draft.updatedAt.slice(0, 10)}</span></li>)}</ul>
              )}
            </div>
            <div className="rounded-xl border border-[#E2DAC6] bg-white p-4">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sidang dijadwalkan</p>
              {periodHearings.length === 0 ? <p className="mt-2 text-xs text-slate-500">Tidak ada sidang dijadwalkan.</p> : (
                <ul className="mt-2 space-y-2">{periodHearings.slice(0, 5).map((hearing) => <li key={hearing.id} className="flex justify-between gap-3 text-xs"><span className="min-w-0 truncate text-slate-700">{hearing.agenda}</span><span className="shrink-0 text-slate-400">{hearing.hearingDate}</span></li>)}</ul>
              )}
            </div>
          </div>
        </div>
      </div>
    )}
  </div>
);
