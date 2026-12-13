// Pure helpers shared by the lawyer workspace views. Kept free of React so the
// tab components and the parent container can use the same behaviour.

export const isCompletedCase = (caseStatus: string) =>
  /selesai|putusan/i.test(caseStatus);

export const isWaitingCase = (caseStatus: string) =>
  /menunggu|konsultasi|mediasi/i.test(caseStatus);

export const formatRupiahInput = (value: string) => {
  const digits = value.replace(/\D/g, '');
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
};

export const formatCaseDate = (value: string) => {
  if (!value) return 'Belum dicatat';
  const parsedDate = new Date(`${value.slice(0, 10)}T12:00:00`);
  return Number.isNaN(parsedDate.getTime())
    ? value
    : new Intl.DateTimeFormat('id-ID', {
      day: '2-digit',
      month: 'long',
      year: 'numeric',
    }).format(parsedDate);
};

export const escapeCsvCell = (value: unknown) => {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^\s*[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
};
