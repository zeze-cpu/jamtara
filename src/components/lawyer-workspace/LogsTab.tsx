import React, { useState } from 'react';
import { Clock3, X } from 'lucide-react';
import type { CourtHearing, LegalCase, LegalDraft, TeamPerformanceReport, WorkLog } from '../../types/office';
import { PerformanceDashboard } from './PerformanceDashboard';

interface LogsTabProps {
  isHead: boolean;
  reportStart: string;
  setReportStart: React.Dispatch<React.SetStateAction<string>>;
  reportEnd: string;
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
  onCreateLog: (event: React.FormEvent) => Promise<boolean>;
}

export const LogsTab: React.FC<LogsTabProps> = (props) => {
  const [logDialogOpen, setLogDialogOpen] = useState(false);
  const exportDisabled = (!!props.reportStart && !!props.reportEnd && props.reportStart > props.reportEnd) ||
    (props.isHead && props.reportScope === 'team' && (props.teamReportLoading || !!props.teamReportError || !props.teamReport));

  return (
    <div>
      <PerformanceDashboard
        isHead={props.isHead}
        reportStart={props.reportStart}
        reportEnd={props.reportEnd}
        setReportStart={props.setReportStart}
        setReportEnd={props.setReportEnd}
        reportScope={props.reportScope}
        setReportScope={props.setReportScope}
        teamReport={props.teamReport}
        teamReportLoading={props.teamReportLoading}
        teamReportError={props.teamReportError}
        cases={props.cases}
        activeWorkspaceCaseCount={props.activeWorkspaceCaseCount}
        completedCaseCount={props.completedCaseCount}
        periodDocuments={props.periodDocuments}
        periodHearings={props.periodHearings}
        periodWorkLogs={props.periodWorkLogs}
        periodTotalHours={props.periodTotalHours}
        periodBillableHours={props.periodBillableHours}
        onExportCsv={props.onExportCsv}
        exportDisabled={exportDisabled}
        onCreateLogClick={() => setLogDialogOpen(true)}
        showCreateLog={!props.isHead || props.reportScope === 'workspace'}
      />

      {logDialogOpen && (
        <div className="fixed inset-0 z-[110] grid place-items-center overflow-y-auto bg-[#030A13]/80 p-4 backdrop-blur-md" onMouseDown={(event) => event.target === event.currentTarget && !props.savingLog && setLogDialogOpen(false)}>
          <form onSubmit={async (event) => { if (await props.onCreateLog(event)) setLogDialogOpen(false); }} className="w-full max-w-lg space-y-4 rounded-2xl border border-[#D4A039]/45 bg-[linear-gradient(145deg,#102139,#081526)] p-5 text-white shadow-[0_28px_90px_rgba(0,0,0,.65)] sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#E5B347]/15 text-[#E5B347]"><Clock3 className="h-5 w-5" /></span><div><h2 className="font-serif-legal text-xl font-semibold">Catat Aktivitas</h2><p className="mt-0.5 text-xs text-white/55">Masukkan durasi dan uraian pekerjaan.</p></div></div>
              <button type="button" aria-label="Tutup" disabled={props.savingLog} onClick={() => setLogDialogOpen(false)} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/55 hover:bg-white/10 hover:text-white disabled:opacity-40"><X className="h-5 w-5" /></button>
            </div>
            <label className="block text-xs font-semibold text-white/75">Nomor Perkara Terkait<input type="text" value={props.logCaseNum} onChange={(event) => props.setLogCaseNum(event.target.value)} placeholder="Contoh: 142/Pid.B/2026" className="mt-1.5 min-h-11 w-full rounded-lg border border-white/15 bg-[#071426] px-3 text-sm text-white placeholder:text-white/35 focus:border-[#D4A039] focus:outline-none" /></label>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-xs font-semibold text-white/75">Durasi (jam)<input type="number" step="0.5" min="0.5" value={props.logHours} onChange={(event) => props.setLogHours(event.target.value)} className="mt-1.5 min-h-11 w-full rounded-lg border border-white/15 bg-[#071426] px-3 text-sm text-white focus:border-[#D4A039] focus:outline-none" /></label>
              <label className="flex cursor-pointer items-end gap-2 pb-3 text-xs text-white/75"><input type="checkbox" checked={props.logBillable} onChange={(event) => props.setLogBillable(event.target.checked)} className="accent-[#E5B347]" />Billable klien</label>
            </div>
            <label className="block text-xs font-semibold text-white/75">Uraian pekerjaan *<textarea required rows={4} value={props.logActivity} onChange={(event) => props.setLogActivity(event.target.value)} placeholder="Contoh: Menelaah berkas perkara..." className="mt-1.5 w-full rounded-lg border border-white/15 bg-[#071426] px-3 py-2.5 text-sm text-white placeholder:text-white/35 focus:border-[#D4A039] focus:outline-none" /></label>
            <div className="flex justify-end gap-2 border-t border-white/10 pt-4"><button type="button" disabled={props.savingLog} onClick={() => setLogDialogOpen(false)} className="min-h-10 rounded-lg border border-white/20 px-4 text-sm font-semibold text-white/75 hover:bg-white/[0.05]">Batal</button><button type="submit" disabled={props.savingLog} className="min-h-10 rounded-lg bg-[#E5B347] px-5 text-sm font-bold text-[#101A26] hover:bg-[#F0C96A] disabled:opacity-50">{props.savingLog ? 'Menyimpan…' : 'Simpan Aktivitas'}</button></div>
          </form>
        </div>
      )}
    </div>
  );
};
