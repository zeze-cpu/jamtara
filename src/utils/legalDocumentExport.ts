import {
  AlignmentType,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { jsPDF } from 'jspdf';
import { sanitizeLegalDocumentHtml } from './legalDocumentHtml';

/**
 * Ekspor dokumen hukum ke format asli: `.docx` (OOXML) dan PDF.
 *
 * Konten editor disimpan sebagai HTML yang sudah disanitasi. Karena itu
 * proses ekspor memakai satu parser HTML yang sama untuk kedua format,
 * supaya susunan paragraf, daftar, dan tabel tidak berbeda antar ekspor.
 */

interface Inline {
  text: string;
  bold: boolean;
  italics: boolean;
  underline: boolean;
}

interface BlockBase {
  align?: 'left' | 'center' | 'right' | 'justify';
}

type Block = BlockBase & (
  | { type: 'paragraph' | 'heading1' | 'heading2' | 'heading3' | 'quote'; children: Inline[] }
  | { type: 'list'; ordered: boolean; items: Inline[][] }
  | { type: 'table'; rows: Inline[][][] }
);

const emptyMarks = () => ({ bold: false, italics: false, underline: false });

function collectInline(node: Node): Inline[] {
  const result: Inline[] = [];
  const walk = (current: Node, marks: ReturnType<typeof emptyMarks>) => {
    if (current.nodeType === Node.TEXT_NODE) {
      result.push({ text: current.textContent || '', ...marks });
      return;
    }
    if (!(current instanceof Element)) return;
    const next = { ...marks };
    if (current.tagName === 'B' || current.tagName === 'STRONG') next.bold = true;
    if (current.tagName === 'I' || current.tagName === 'EM') next.italics = true;
    if (current.tagName === 'U') next.underline = true;
    if (current.tagName === 'BR') {
      result.push({ text: '\n', ...next });
      return;
    }
    for (const child of Array.from(current.childNodes)) walk(child, next);
  };
  walk(node, emptyMarks());
  return result.filter((item) => item.text.length > 0);
}

function readAlignment(node: Element): 'left' | 'center' | 'right' | 'justify' | undefined {
  const value = (node as HTMLElement).style?.textAlign;
  return value === 'left' || value === 'center' || value === 'right' || value === 'justify'
    ? value
    : undefined;
}

function htmlToBlocks(html: string): Block[] {
  const parsed = new DOMParser().parseFromString(sanitizeLegalDocumentHtml(html), 'text/html');
  const blocks: Block[] = [];
  for (const node of Array.from(parsed.body.childNodes)) {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = (node.textContent || '').trim();
      if (text) blocks.push({ type: 'paragraph', children: [{ text, ...emptyMarks() }] });
      continue;
    }
    if (!(node instanceof Element)) continue;

    if (node.tagName === 'UL' || node.tagName === 'OL') {
      blocks.push({
        type: 'list',
        ordered: node.tagName === 'OL',
        items: Array.from(node.children)
          .filter((item) => item.tagName === 'LI')
          .map(collectInline),
      });
      continue;
    }
    if (node.tagName === 'TABLE') {
      blocks.push({
        type: 'table',
        rows: Array.from(node.querySelectorAll('tr')).map((row) =>
          Array.from(row.children)
            .filter((cell) => cell.tagName === 'TD' || cell.tagName === 'TH')
            .map(collectInline)
        ),
      });
      continue;
    }

    const type = node.tagName === 'H1' ? 'heading1'
      : node.tagName === 'H2' ? 'heading2'
        : node.tagName === 'H3' ? 'heading3'
          : node.tagName === 'BLOCKQUOTE' ? 'quote'
            : 'paragraph';
    blocks.push({ type, children: collectInline(node), align: readAlignment(node) });
  }
  return blocks;
}

function textBlocks(title: string, value: string): Block[] {
  if (!value.trim()) return [];
  return [
    { type: 'heading2', children: [{ text: title, ...emptyMarks() }] },
    ...value.split(/\r?\n/).map((line) => ({
      type: 'paragraph' as const,
      children: [{ text: line, ...emptyMarks() }],
    })),
  ];
}

function buildBlocks(title: string, content: string, caseLabel?: string, legalBasis = '', evidenceList = ''): Block[] {
  const blocks: Block[] = [
    { type: 'heading1', children: [{ text: title || 'Dokumen Hukum', ...emptyMarks() }], align: 'center' },
  ];
  if (caseLabel) {
    blocks.push({
      type: 'paragraph',
      children: [{ text: caseLabel, ...emptyMarks() }],
      align: 'center',
    });
  }
  blocks.push(...htmlToBlocks(content));
  blocks.push(...textBlocks('Dasar Hukum', legalBasis));
  blocks.push(...textBlocks('Daftar Lampiran / Alat Bukti', evidenceList));
  return blocks;
}

function docxRuns(inlines: Inline[]): TextRun[] {
  const runs: TextRun[] = [];
  for (const item of inlines) {
    const parts = item.text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) runs.push(new TextRun({ break: 1 }));
      if (!part) return;
      runs.push(new TextRun({
        text: part,
        bold: item.bold,
        italics: item.italics,
        underline: item.underline ? {} : undefined,
      }));
    });
  }
  return runs;
}

function alignment(value?: Block['align']) {
  if (value === 'center') return AlignmentType.CENTER;
  if (value === 'right') return AlignmentType.RIGHT;
  if (value === 'justify') return AlignmentType.JUSTIFIED;
  return AlignmentType.LEFT;
}

function docxChildren(blocks: Block[]) {
  return blocks.flatMap((block): (Paragraph | Table)[] => {
    if (block.type === 'table') {
      return [new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: block.rows.map((row) => new TableRow({
          children: row.map((cell) => new TableCell({
            children: [new Paragraph({ children: docxRuns(cell) })],
            margins: { top: 80, bottom: 80, left: 100, right: 100 },
          })),
        })),
      })];
    }
    if (block.type === 'list') {
      return block.items.map((item, itemIndex) => new Paragraph({
        children: docxRuns([
          { text: block.ordered ? `${itemIndex + 1}. ` : '• ', ...emptyMarks() },
          ...item,
        ]),
        indent: { left: 360 },
        alignment: alignment(block.align),
      }));
    }
    const heading = block.type.startsWith('heading');
    return [new Paragraph({
      children: docxRuns(block.children),
      heading: block.type === 'heading1' ? HeadingLevel.TITLE
        : block.type === 'heading2' ? HeadingLevel.HEADING_1
          : block.type === 'heading3' ? HeadingLevel.HEADING_2
            : undefined,
      alignment: alignment(block.align ?? (heading ? 'center' : undefined)),
      spacing: { after: heading ? 160 : 100 },
      ...(block.type === 'quote' ? { indent: { left: 480 } } : {}),
    })];
  });
}

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function safeFileName(title: string, extension: string) {
  const base = title.replace(/[\\/:*?"<>|]+/g, '-').trim() || 'Dokumen Hukum';
  return `${base}.${extension}`;
}

export async function exportLegalDocumentDocx(
  title: string,
  content: string,
  caseLabel?: string,
  legalBasis = '',
  evidenceList = ''
): Promise<void> {
  const document = new Document({
    creator: 'Kantor Hukum Jamtara',
    title: title || 'Dokumen Hukum',
    styles: { default: { document: { run: { font: 'Times New Roman', size: 24 } } } },
    sections: [{
      properties: { page: { margin: { top: 1418, right: 1247, bottom: 1418, left: 1247 } } },
      children: docxChildren(buildBlocks(title, content, caseLabel, legalBasis, evidenceList)),
    }],
  });
  const blob = await Packer.toBlob(document);
  saveBlob(blob, safeFileName(title, 'docx'));
}

const PAGE_WIDTH_MM = 210;
const MARGIN_MM = 22;
const CONTENT_WIDTH_MM = PAGE_WIDTH_MM - MARGIN_MM * 2;
const PAGE_BOTTOM_MM = 275;

interface PdfCursor { y: number }

function ensureSpace(doc: jsPDF, cursor: PdfCursor, needed: number) {
  if (cursor.y + needed <= PAGE_BOTTOM_MM) return;
  doc.addPage();
  cursor.y = MARGIN_MM;
}

function writeLine(
  doc: jsPDF,
  cursor: PdfCursor,
  text: string,
  options: { size?: number; bold?: boolean; center?: boolean; indent?: number } = {}
) {
  const size = options.size ?? 11;
  const indent = options.indent ?? 0;
  doc.setFont('helvetica', options.bold ? 'bold' : 'normal');
  doc.setFontSize(size);
  const lines = doc.splitTextToSize(text || ' ', CONTENT_WIDTH_MM - indent) as string[];
  const lineHeight = size * 0.42;
  for (const line of lines) {
    ensureSpace(doc, cursor, lineHeight);
    const x = options.center
      ? (PAGE_WIDTH_MM - (doc.getTextWidth(line) as number)) / 2
      : MARGIN_MM + indent;
    doc.text(line, x, cursor.y);
    cursor.y += lineHeight;
  }
}

function writeInline(doc: jsPDF, cursor: PdfCursor, inlines: Inline[], indent = 0) {
  for (const item of inlines) {
    const parts = item.text.split('\n');
    parts.forEach((part, index) => {
      if (index > 0) {
        ensureSpace(doc, cursor, 5);
        cursor.y += 5;
      }
      if (part) writeLine(doc, cursor, part, {
        bold: item.bold,
        indent,
        size: 11,
      });
    });
  }
}

export function exportLegalDocumentPdf(
  title: string,
  content: string,
  caseLabel?: string,
  legalBasis = '',
  evidenceList = ''
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const cursor: PdfCursor = { y: MARGIN_MM };
  const blocks = buildBlocks(title, content, caseLabel, legalBasis, evidenceList);

  for (const block of blocks) {
    if (block.type === 'table') {
      for (const row of block.rows) {
        const cells = row.map((cell) => cell.map((item) => item.text).join(''));
        writeLine(doc, cursor, cells.join('  |  '), { size: 9, indent: 2 });
      }
      cursor.y += 2;
      continue;
    }
    if (block.type === 'list') {
      block.items.forEach((item, itemIndex) => {
        const prefix = block.ordered ? `${itemIndex + 1}. ` : '• ';
        writeInline(doc, cursor, [{ text: prefix, ...emptyMarks() }, ...item], 6);
      });
      continue;
    }
    writeInline(doc, cursor, block.children, block.type === 'quote' ? 8 : 0);
    if (block.type.startsWith('heading')) cursor.y += 2;
  }

  doc.save(safeFileName(title, 'pdf'));
}
