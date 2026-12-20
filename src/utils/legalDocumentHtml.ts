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

// Ekspor DOCX/PDF asli berada di `legalDocumentExport.ts`; berkas ini hanya
// menyiapkan HTML dokumen yang aman untuk editor dan pratinjau.
