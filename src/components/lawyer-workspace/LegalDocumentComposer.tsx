import React, { useEffect, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronDown,
  Expand,
  FileDown,
  FileText,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minimize2,
  Printer,
  Table,
  Underline,
  X,
} from 'lucide-react';
import { EditorContent, useEditor, type Editor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import TextAlign from '@tiptap/extension-text-align';
import Placeholder from '@tiptap/extension-placeholder';
import { TableKit } from '@tiptap/extension-table';
import { DOC_TYPES, DRAFT_TEMPLATES } from '../../data/legalTemplates';
import type { RoomWorkspace } from '../../types/office';
import { sanitizeLegalDocumentHtml } from '../../utils/legalDocumentHtml';

type TemplateGroup = 'Semua' | 'Pidana' | 'Perdata' | 'Lainnya';

const getTemplateGroup = (type: string): Exclude<TemplateGroup, 'Semua'> => {
  if (/eksepsi|pembelaan|pledoi|pidana/i.test(type)) return 'Pidana';
  if (/gugatan|perdata|kontrak|perjanjian|somasi/i.test(type)) return 'Perdata';
  return 'Lainnya';
};

interface LegalDocumentComposerProps {
  workspace: RoomWorkspace;
  draftTitle: string;
  setDraftTitle: React.Dispatch<React.SetStateAction<string>>;
  docType: string;
  setDocType: React.Dispatch<React.SetStateAction<string>>;
  linkedCaseId: string;
  setLinkedCaseId: React.Dispatch<React.SetStateAction<string>>;
  legalBasis: string;
  setLegalBasis: React.Dispatch<React.SetStateAction<string>>;
  draftContent: string;
  setDraftContent: React.Dispatch<React.SetStateAction<string>>;
  evidenceList: string;
  setEvidenceList: React.Dispatch<React.SetStateAction<string>>;
  submitForReview: boolean;
  setSubmitForReview: React.Dispatch<React.SetStateAction<boolean>>;
  savingDraft: boolean;
  onApplyTemplate: (type: string) => void;
  onCreateDraft: (event: React.FormEvent) => void;
  onClose: () => void;
}

export const LegalDocumentComposer: React.FC<LegalDocumentComposerProps> = ({
  workspace,
  draftTitle,
  setDraftTitle,
  docType,
  setDocType,
  linkedCaseId,
  setLinkedCaseId,
  legalBasis,
  setLegalBasis,
  draftContent,
  setDraftContent,
  evidenceList,
  setEvidenceList,
  submitForReview,
  setSubmitForReview,
  savingDraft,
  onApplyTemplate,
  onCreateDraft,
  onClose,
}) => {
  const [templateGroup, setTemplateGroup] = useState<TemplateGroup>('Semua');
  const [expanded, setExpanded] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [exportError, setExportError] = useState('');
  const [hasChanges, setHasChanges] = useState(true);
  const selectedCase = workspace.cases.find((caseItem) => caseItem.id === linkedCaseId);
  const safeContent = sanitizeLegalDocumentHtml(draftContent);
  const visibleTemplates = DOC_TYPES.filter((type) => templateGroup === 'Semua' || getTemplateGroup(type) === templateGroup);
  const lastSyncedContent = useRef(draftContent);

  /**
   * Editor TipTap menggantikan contentEditable + document.execCommand yang
   * sudah ditinggalkan browser. HTML dari editor tetap disimpan di state
   * `draftContent`, sehingga kontrak penyimpanan dan backend tidak berubah.
   */
  const editor = useEditor({
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      Placeholder.configure({
        placeholder: 'Pilih template atau mulai mengetik dokumen di sini...',
      }),
      TableKit,
    ],
    content: safeContent,
    onUpdate: ({ editor: current }) => {
      const html = sanitizeLegalDocumentHtml(current.getHTML());
      lastSyncedContent.current = html;
      setDraftContent(html);
      setHasChanges(true);
    },
  });

  // Template atau draf yang dimuat dari server mengubah `draftContent` dari
  // luar editor. Sinkronkan sekali tanpa memicu onUpdate agar tidak loop.
  useEffect(() => {
    if (!editor) return;
    if (draftContent === lastSyncedContent.current) return;
    if (editor.getHTML() === draftContent) {
      lastSyncedContent.current = draftContent;
      return;
    }
    editor.commands.setContent(draftContent, { emitUpdate: false });
    lastSyncedContent.current = draftContent;
  }, [draftContent, editor]);

  const runCommand = (action: (current: Editor) => void) => {
    if (editor) action(editor);
  };

  const setBlockType = (value: string) => {
    runCommand((current) => {
      const chain = current.chain().focus();
      if (value === 'h1') chain.setHeading({ level: 1 }).run();
      else if (value === 'h2') chain.setHeading({ level: 2 }).run();
      else if (value === 'h3') chain.setHeading({ level: 3 }).run();
      else if (value === 'blockquote') chain.toggleBlockquote().run();
      else chain.setParagraph().run();
    });
  };

  const insertLink = () => {
    const url = window.prompt('Masukkan alamat tautan:');
    if (!url) return;
    if (!/^(https?:|mailto:)/i.test(url.trim())) {
      setExportError('Tautan harus diawali http://, https://, atau mailto:');
      return;
    }
    runCommand((current) => current.chain().focus().setLink({ href: url.trim() }).run());
  };

  const caseLabel = selectedCase ? `${selectedCase.caseNumber} · ${selectedCase.clientName}` : undefined;
  const exportTitle = draftTitle.trim() || docType;
  const handleDownloadWord = async () => {
    setExportError('');
    try {
      const html = editor ? sanitizeLegalDocumentHtml(editor.getHTML()) : draftContent;
      // Pustaka DOCX/PDF dimuat hanya saat dipakai agar bundle awal tetap ringan.
      const { exportLegalDocumentDocx } = await import('../../utils/legalDocumentExport');
      await exportLegalDocumentDocx(exportTitle, html, caseLabel, legalBasis, evidenceList);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Ekspor DOCX gagal dibuat.');
    }
  };
  const handleDownloadPdf = async () => {
    setExportError('');
    try {
      const html = editor ? sanitizeLegalDocumentHtml(editor.getHTML()) : draftContent;
      const { exportLegalDocumentPdf } = await import('../../utils/legalDocumentExport');
      exportLegalDocumentPdf(exportTitle, html, caseLabel, legalBasis, evidenceList);
    } catch (error) {
      setExportError(error instanceof Error ? error.message : 'Ekspor PDF gagal dibuat.');
    }
  };

  const toolbarButton = (
    label: string,
    icon: React.ReactNode,
    action: (current: Editor) => void,
    active?: (current: Editor) => boolean
  ) => (
    <button
      key={label}
      type="button"
      aria-label={label}
      aria-pressed={active ? Boolean(editor && active(editor)) : undefined}
      title={label}
      onMouseDown={(event) => event.preventDefault()}
      onClick={() => runCommand(action)}
      className={`inline-flex h-8 w-8 items-center justify-center rounded-md transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A039] ${editor && active?.(editor) ? 'bg-[#D4A039]/20 text-[#8A6414]' : 'text-[#263347] hover:bg-[#E8EDF4]'}`}
    >
      {icon}
    </button>
  );

  return (
    <div className={`fixed z-[130] bg-[#030A13]/80 p-2 backdrop-blur-md sm:p-4 ${expanded ? 'inset-0' : 'inset-2 sm:inset-5'}`}>
      <form onSubmit={onCreateDraft} className="mx-auto flex h-full max-w-[1500px] flex-col overflow-hidden rounded-2xl border border-[#D4A039]/55 bg-[#08172A] text-white shadow-[0_30px_100px_rgba(0,0,0,0.6)]">
        <header className="flex min-h-[62px] items-center justify-between gap-3 border-b border-white/[0.09] px-4 sm:px-5">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#16345A] text-[#7FB3FF]"><FileText className="h-5 w-5" /></span>
            <div className="min-w-0">
              <h2 className="truncate text-sm font-semibold text-white sm:text-base">Susun Draf Hukum</h2>
              <p className="truncate text-[10px] text-white/45">{selectedCase ? `${selectedCase.caseNumber} · ${selectedCase.clientName}` : 'Dokumen umum'}</p>
            </div>
            <span className="ml-1 hidden items-center gap-1.5 text-[10px] text-white/45 md:flex"><span className={`h-2 w-2 rounded-full ${hasChanges ? 'bg-amber-400' : 'bg-emerald-400'}`} />{hasChanges ? 'Belum disimpan' : 'Tersimpan'}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1.5">
            <button type="button" onClick={() => setExpanded((value) => !value)} title={expanded ? 'Perkecil editor' : 'Perbesar editor'} aria-label={expanded ? 'Perkecil editor' : 'Perbesar editor'} className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-white/65 transition hover:bg-white/[0.06] hover:text-white">
              {expanded ? <Minimize2 className="h-4 w-4" /> : <Expand className="h-4 w-4" />}
            </button>
            <button type="button" onClick={onClose} aria-label="Tutup editor" className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-white/[0.1] text-white/65 transition hover:bg-white/[0.06] hover:text-white"><X className="h-4 w-4" /></button>
          </div>
        </header>

        <div className="flex min-h-0 flex-1">
          <aside className="hidden w-[255px] shrink-0 flex-col border-r border-white/[0.09] bg-[#0A1A2D] md:flex">
            <div className="border-b border-white/[0.08] p-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white">Template Dokumen</h3>
                <span className="rounded-full bg-[#D4A039]/20 px-2 py-1 text-[9px] font-semibold text-[#F0C978]">{DOC_TYPES.length} Template</span>
              </div>
              <div className="mt-3 grid grid-cols-4 gap-1 rounded-lg bg-[#061222] p-1">
                {(['Semua', 'Pidana', 'Perdata', 'Lainnya'] as const).map((group) => (
                  <button key={group} type="button" onClick={() => setTemplateGroup(group)} className={`rounded-md px-1 py-1.5 text-[9px] font-semibold transition ${templateGroup === group ? 'bg-[#D4A039] text-[#111A27]' : 'text-white/55 hover:text-white'}`}>{group}</button>
                ))}
              </div>
            </div>
            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto p-3">
              {visibleTemplates.map((type) => {
                const active = type === docType;
                return (
                  <article key={type} className={`flex items-center gap-2.5 rounded-lg border p-2.5 transition ${active ? 'border-[#D4A039] bg-[#D4A039]/[0.11]' : 'border-white/[0.07] bg-[#0C1C30] hover:border-white/20'}`}>
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#17365B] text-[#7FB3FF]"><FileText className="h-4 w-4" /></span>
                    <div className="min-w-0 flex-1"><p className="truncate text-[10px] font-semibold text-white">{type}</p><p className="mt-0.5 truncate text-[9px] text-white/45">{DRAFT_TEMPLATES[type] ? 'Format siap digunakan' : 'Format umum'}</p></div>
                    <button type="button" onClick={() => onApplyTemplate(type)} className={`shrink-0 rounded-md px-2 py-1.5 text-[9px] font-bold transition ${active ? 'bg-[#D4A039] text-[#111A27]' : 'border border-white/[0.12] text-white/70 hover:border-[#D4A039]/60 hover:text-[#F0C978]'}`}>{active ? 'Dipilih' : 'Gunakan'}</button>
                  </article>
                );
              })}
            </div>
            <div className="border-t border-white/[0.08] px-3 py-3 text-[9px] leading-4 text-white/45"><span className="mr-1 text-[#6FA9FF]">ⓘ</span>Template adalah kerangka awal. Periksa kembali fakta dan dasar hukum sebelum diajukan.</div>
          </aside>

          <main className="flex min-w-0 flex-1 flex-col bg-[#E9EDF2]">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#D5DCE5] bg-white px-3 py-2 sm:px-4">
              <input value={draftTitle} onChange={(event) => { setDraftTitle(event.target.value); setHasChanges(true); }} placeholder="Judul dokumen" aria-label="Judul dokumen" className="h-9 min-w-[170px] flex-1 rounded-md border border-[#D8DEE7] bg-[#F8FAFC] px-3 text-xs font-semibold text-[#182337] outline-none placeholder:font-normal placeholder:text-[#8390A2] focus:border-[#D4A039]" />
              <select value={docType} onChange={(event) => { setDocType(event.target.value); setHasChanges(true); }} aria-label="Jenis dokumen" className="h-9 max-w-[190px] rounded-md border border-[#D8DEE7] bg-white px-2 text-[10px] text-[#263347] outline-none focus:border-[#D4A039]">
                {DOC_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
              <select value={linkedCaseId} onChange={(event) => { setLinkedCaseId(event.target.value); setHasChanges(true); }} aria-label="Perkara terkait" className="h-9 max-w-[210px] rounded-md border border-[#D8DEE7] bg-white px-2 text-[10px] text-[#263347] outline-none focus:border-[#D4A039]">
                <option value="">Dokumen umum</option>
                {workspace.cases.map((caseItem) => <option key={caseItem.id} value={caseItem.id}>{caseItem.caseNumber} · {caseItem.clientName}</option>)}
              </select>
              <select value="" onChange={(event) => { if (event.target.value) onApplyTemplate(event.target.value); }} aria-label="Pilih template" className="h-9 max-w-[150px] rounded-md border border-[#D8DEE7] bg-white px-2 text-[10px] text-[#263347] outline-none focus:border-[#D4A039] md:hidden">
                <option value="">Template…</option>
                {DOC_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-0.5 border-b border-[#D5DCE5] bg-[#F7F8FA] px-2 py-1.5 sm:px-3">
              <select aria-label="Gaya paragraf" value={editor?.isActive('heading', { level: 1 }) ? 'h1' : editor?.isActive('heading', { level: 2 }) ? 'h2' : editor?.isActive('heading', { level: 3 }) ? 'h3' : editor?.isActive('blockquote') ? 'blockquote' : 'p'} onChange={(event) => setBlockType(event.target.value)} className="mr-1 h-8 rounded-md border border-[#D8DEE7] bg-white px-2 text-[10px] text-[#263347]">
                <option value="p">Normal</option><option value="h1">Judul 1</option><option value="h2">Judul 2</option><option value="h3">Judul 3</option><option value="blockquote">Kutipan</option>
              </select>
              {toolbarButton('Tebal', <Bold className="h-4 w-4" />, (current) => current.chain().focus().toggleBold().run(), (current) => current.isActive('bold'))}
              {toolbarButton('Miring', <Italic className="h-4 w-4" />, (current) => current.chain().focus().toggleItalic().run(), (current) => current.isActive('italic'))}
              {toolbarButton('Garis bawah', <Underline className="h-4 w-4" />, (current) => current.chain().focus().toggleUnderline().run(), (current) => current.isActive('underline'))}
              <span className="mx-1 h-5 w-px bg-[#D5DCE5]" />
              {toolbarButton('Rata kiri', <AlignLeft className="h-4 w-4" />, (current) => current.chain().focus().setTextAlign('left').run(), (current) => current.isActive({ textAlign: 'left' }))}
              {toolbarButton('Rata tengah', <AlignCenter className="h-4 w-4" />, (current) => current.chain().focus().setTextAlign('center').run(), (current) => current.isActive({ textAlign: 'center' }))}
              {toolbarButton('Rata kanan', <AlignRight className="h-4 w-4" />, (current) => current.chain().focus().setTextAlign('right').run(), (current) => current.isActive({ textAlign: 'right' }))}
              {toolbarButton('Rata penuh', <AlignJustify className="h-4 w-4" />, (current) => current.chain().focus().setTextAlign('justify').run(), (current) => current.isActive({ textAlign: 'justify' }))}
              <span className="mx-1 h-5 w-px bg-[#D5DCE5]" />
              {toolbarButton('Daftar poin', <List className="h-4 w-4" />, (current) => current.chain().focus().toggleBulletList().run(), (current) => current.isActive('bulletList'))}
              {toolbarButton('Daftar angka', <ListOrdered className="h-4 w-4" />, (current) => current.chain().focus().toggleOrderedList().run(), (current) => current.isActive('orderedList'))}
              {toolbarButton('Sisipkan tabel', <Table className="h-4 w-4" />, (current) => current.chain().focus().insertTable({ rows: 2, cols: 2, withHeaderRow: false }).run())}
              <button type="button" aria-label="Sisipkan tautan" title="Sisipkan tautan" onMouseDown={(event) => event.preventDefault()} onClick={insertLink} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#263347] transition hover:bg-[#E8EDF4] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D4A039]"><Link2 className="h-4 w-4" /></button>
              <span className="ml-auto hidden items-center gap-1 px-2 text-[9px] text-[#7A8798] sm:flex">Format dokumen</span>
              <ChevronDown className="mr-1 hidden h-3 w-3 text-[#7A8798] sm:block" />
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-7 sm:py-6">
              <div className="mx-auto min-h-full w-full max-w-[820px] border border-[#D9DEE5] bg-white px-7 py-8 text-[#172033] shadow-[0_5px_22px_rgba(21,35,55,0.11)] sm:px-14 sm:py-12">
                <EditorContent editor={editor} className="legal-document-editor min-h-[58vh] outline-none" aria-label="Isi dokumen hukum" />
              </div>
            </div>

            <div className="grid gap-2 border-t border-[#D5DCE5] bg-white px-3 py-2.5 sm:grid-cols-[minmax(150px,1fr)_minmax(130px,auto)_auto_auto_auto] sm:items-center sm:px-4">
              <details className="group min-w-0">
                <summary className="cursor-pointer text-[10px] font-semibold text-[#59677A]">Informasi tambahan <span className="text-[#9AA4B2]">(dasar hukum dan lampiran)</span></summary>
                <div className="absolute bottom-[62px] left-3 right-3 z-10 grid gap-2 rounded-xl border border-[#D5DCE5] bg-white p-3 shadow-xl sm:left-auto sm:right-[280px] sm:w-[420px]">
                  <textarea rows={2} value={legalBasis} onChange={(event) => { setLegalBasis(event.target.value); setHasChanges(true); }} placeholder="Dasar hukum (opsional)" className="resize-y rounded-lg border border-[#D8DEE7] px-3 py-2 text-[10px] text-[#263347] outline-none focus:border-[#D4A039]" />
                  <textarea rows={2} value={evidenceList} onChange={(event) => { setEvidenceList(event.target.value); setHasChanges(true); }} placeholder="Daftar lampiran / alat bukti (opsional)" className="resize-y rounded-lg border border-[#D8DEE7] px-3 py-2 text-[10px] text-[#263347] outline-none focus:border-[#D4A039]" />
                </div>
              </details>
              <label className="flex items-center gap-2 text-[10px] text-[#59677A]">
                <input type="checkbox" checked={submitForReview} onChange={(event) => setSubmitForReview(event.target.checked)} className="h-3.5 w-3.5 accent-[#D4A039]" />
                Ajukan ke Kepala Pengacara
              </label>
              <button type="button" onClick={() => { if (editor) lastSyncedContent.current = sanitizeLegalDocumentHtml(editor.getHTML()); setDraftContent(sanitizeLegalDocumentHtml(editor?.getHTML() || draftContent)); setPreviewOpen(true); }} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C9D1DC] px-3 text-[10px] font-semibold text-[#364357] transition hover:bg-[#F3F5F8]"><FileText className="h-3.5 w-3.5" /> Pratinjau</button>
              <button type="button" onClick={() => void handleDownloadWord()} className="inline-flex min-h-9 items-center justify-center gap-1.5 rounded-lg border border-[#C9D1DC] px-3 text-[10px] font-semibold text-[#364357] transition hover:bg-[#F3F5F8]"><FileDown className="h-3.5 w-3.5" /> Word (.docx)</button>
              <div className="flex gap-2">
              <button type="button" onClick={() => void handleDownloadPdf()} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#C9D1DC] px-3 text-[10px] font-semibold text-[#364357] transition hover:bg-[#F3F5F8]"><Printer className="h-3.5 w-3.5" /> Unduh PDF</button>
                <button type="submit" disabled={savingDraft || !draftTitle.trim() || !draftContent.trim()} className="inline-flex min-h-9 flex-1 items-center justify-center gap-1.5 rounded-lg bg-gradient-to-br from-[#F0C978] to-[#D4A039] px-3 text-[10px] font-bold text-[#111A27] transition hover:brightness-105 disabled:cursor-wait disabled:opacity-55"><Check className="h-3.5 w-3.5" />{savingDraft ? 'Menyimpan...' : submitForReview ? 'Simpan & Ajukan' : 'Simpan Draf'}</button>
              </div>
            </div>
            {exportError && <p role="alert" className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-[10px] text-rose-700">{exportError}</p>}
          </main>
        </div>
      </form>

      {previewOpen && (
        <div className="fixed inset-0 z-[140] grid place-items-center bg-[#030A13]/80 p-3 backdrop-blur-sm sm:p-6" onMouseDown={(event) => event.target === event.currentTarget && setPreviewOpen(false)}>
          <section role="dialog" aria-modal="true" aria-label="Pratinjau dokumen" className="flex max-h-[94vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#D4A039]/50 bg-[#0B1B2E] shadow-2xl">
            <header className="flex items-center justify-between border-b border-white/[0.1] px-4 py-3"><div><p className="text-xs font-semibold text-white">Pratinjau Dokumen</p><p className="mt-0.5 text-[10px] text-white/45">{exportTitle}</p></div><button type="button" onClick={() => setPreviewOpen(false)} aria-label="Tutup pratinjau" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/60 hover:bg-white/[0.08] hover:text-white"><X className="h-4 w-4" /></button></header>
            <div className="overflow-y-auto bg-[#E9EDF2] p-4 sm:p-8"><article className="legal-document-preview mx-auto min-h-[70vh] max-w-[760px] bg-white px-8 py-10 text-[#172033] shadow-lg sm:px-16 sm:py-16"><h1 className="mb-2 text-center font-serif-legal text-xl font-bold uppercase">{exportTitle}</h1>{caseLabel && <p className="mb-8 text-center text-xs text-[#526071]">{caseLabel}</p>}<div dangerouslySetInnerHTML={{ __html: safeContent }} />{legalBasis && <section className="mt-8"><h2 className="mb-2 text-sm font-bold">Dasar Hukum</h2><p className="whitespace-pre-wrap">{legalBasis}</p></section>}{evidenceList && <section className="mt-6"><h2 className="mb-2 text-sm font-bold">Daftar Lampiran / Alat Bukti</h2><p className="whitespace-pre-wrap">{evidenceList}</p></section>}</article></div>
          </section>
        </div>
      )}

      <style>{`
        .legal-document-editor { font-family: Georgia, "Times New Roman", serif; font-size: 14px; line-height: 1.8; }
        .legal-document-editor:focus { outline: none; }
        .legal-document-editor p.is-editor-empty:first-child::before { content: attr(data-placeholder); color: #9aa4b2; float: left; height: 0; pointer-events: none; }
        .legal-document-editor p { margin: 0 0 0.65em; }
        .legal-document-editor h1, .legal-document-editor h2, .legal-document-editor h3 { margin: 0.8em 0 0.45em; font-weight: 700; text-align: center; }
        .legal-document-editor ul, .legal-document-editor ol { margin: 0.5em 0; padding-left: 2em; }
        .legal-document-editor blockquote { margin: 1em 2em; color: #49566a; border-left: 3px solid #D4A039; padding-left: 0.8em; }
        .legal-document-editor table { width: 100%; border-collapse: collapse; margin: 1em 0; }
        .legal-document-editor td, .legal-document-editor th { border: 1px solid #aeb8c5; padding: 6px; }
        .legal-document-editor a { color: #8A6414; text-decoration: underline; }
        .legal-document-preview { font-family: Georgia, "Times New Roman", serif; font-size: 14px; line-height: 1.8; }
        .legal-document-preview p { margin: 0 0 0.65em; text-align: justify; }
        .legal-document-preview h1, .legal-document-preview h2, .legal-document-preview h3 { font-weight: 700; }
        .legal-document-preview ul, .legal-document-preview ol { padding-left: 2em; }
      `}</style>
    </div>
  );
};
