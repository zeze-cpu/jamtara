const ALLOWED_TAGS = new Set([
  'P', 'BR', 'DIV', 'H1', 'H2', 'H3', 'BLOCKQUOTE', 'B', 'STRONG', 'I', 'EM', 'U',
  'UL', 'OL', 'LI', 'A', 'TABLE', 'THEAD', 'TBODY', 'TR', 'TH', 'TD',
]);

const escapeHtml = (value: string) => value
  .replace(/&/g, '&amp;')
  .replace(/</g, '&lt;')
  .replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;')
  .replace(/'/g, '&#39;');

export function sanitizeLegalDocumentHtml(value: string): string {
  if (typeof DOMParser === 'undefined') {
    return `<p>${escapeHtml(value).replace(/\n/g, '<br>')}</p>`;
  }

  const source = new DOMParser().parseFromString(value, 'text/html');
  const copyNode = (node: Node): string => {
    if (node.nodeType === Node.TEXT_NODE) return escapeHtml(node.textContent || '');
    if (!(node instanceof Element)) return '';

    const children = Array.from(node.childNodes).map(copyNode).join('');
    if (!ALLOWED_TAGS.has(node.tagName)) return children;
    if (node.tagName === 'BR') return '<br>';

    if (node.tagName === 'A') {
      const href = node.getAttribute('href') || '';
      if (/^(https?:|mailto:)/i.test(href)) return `<a href="${escapeHtml(href)}">${children}</a>`;
      return children;
    }

    const tag = node.tagName.toLowerCase();
    const alignment = ['left', 'center', 'right', 'justify'].includes((node as HTMLElement).style?.textAlign)
      ? (node as HTMLElement).style.textAlign
      : '';
    const safeStyle = alignment && ['p', 'div', 'h1', 'h2', 'h3', 'blockquote'].includes(tag)
      ? ` style="text-align:${alignment}"`
      : '';
    return `<${tag}${safeStyle}>${children}</${tag}>`;
  };

  return Array.from(source.body.childNodes).map(copyNode).join('');
}

export function legalTextToHtml(value: string): string {
  return value
    .split(/\r?\n/)
    .map((line) => line.trim() ? `<p>${escapeHtml(line)}</p>` : '<p><br></p>')
    .join('');
}

const textSection = (title: string, value: string) => value.trim()
  ? `<section class="extra-section"><h2>${escapeHtml(title)}</h2>${value.split(/\r?\n/).map((line) => `<p>${escapeHtml(line)}</p>`).join('')}</section>`
  : '';

export function createLegalDocumentHtml(title: string, content: string, caseLabel?: string, legalBasis = '', evidenceList = ''): string {
  const safeTitle = escapeHtml(title || 'Dokumen Hukum');
  const safeCase = caseLabel ? `<p class="case-label">${escapeHtml(caseLabel)}</p>` : '';
  const safeContent = sanitizeLegalDocumentHtml(content);
  return `<!doctype html><html><head><meta charset="utf-8"><title>${safeTitle}</title><style>
    @page{size:A4;margin:25mm 22mm}body{font-family:"Times New Roman",serif;color:#111;font-size:12pt;line-height:1.65}
    h1{font-size:16pt;text-align:center;text-transform:uppercase;margin:0 0 8pt}h2{font-size:14pt}
    .case-label{text-align:center;font-size:10pt;margin:0 0 24pt;color:#444}p{margin:0 0 8pt;text-align:justify}
    ul,ol{padding-left:28pt}table{width:100%;border-collapse:collapse}td,th{border:1px solid #555;padding:5pt}
    blockquote{margin:10pt 20pt}a{color:#111;text-decoration:underline}.extra-section{margin-top:24pt}.extra-section p{text-align:left}
  </style></head><body><h1>${safeTitle}</h1>${safeCase}${safeContent}${textSection('Dasar Hukum', legalBasis)}${textSection('Daftar Lampiran / Alat Bukti', evidenceList)}</body></html>`;
}

export function downloadWordDocument(title: string, content: string, caseLabel?: string, legalBasis = '', evidenceList = '') {
  const html = createLegalDocumentHtml(title, content, caseLabel, legalBasis, evidenceList);
  const blob = new Blob(['\ufeff', html], { type: 'application/msword;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${(title || 'Dokumen Hukum').replace(/[\\/:*?"<>|]+/g, '-').trim() || 'Dokumen Hukum'}.doc`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function printLegalDocument(title: string, content: string, caseLabel?: string, legalBasis = '', evidenceList = '') {
  const printWindow = window.open('', '_blank');
  if (!printWindow) throw new Error('Izinkan jendela baru di browser untuk mencetak PDF.');
  printWindow.document.open();
  printWindow.document.write(createLegalDocumentHtml(title, content, caseLabel, legalBasis, evidenceList));
  printWindow.document.close();
  window.setTimeout(() => {
    printWindow.focus();
    printWindow.print();
  }, 250);
}
