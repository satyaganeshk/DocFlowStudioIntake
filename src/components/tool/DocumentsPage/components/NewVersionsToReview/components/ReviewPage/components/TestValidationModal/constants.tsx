export const scoreColor = (score: number): 'error' | 'warning' | 'success' => (score < 40 ? 'error' : score < 70 ? 'warning' : 'success');

export const sortFailedFirst = <T extends { status: string }>(fields: T[] = []): T[] => [...fields.filter((f) => f.status?.toLowerCase() !== 'pass'), ...fields.filter((f) => f.status?.toLowerCase() === 'pass')];

export const formatFieldValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return 'None';
  if (typeof value === 'boolean') return value ? 'true' : 'false';
  return String(value);
};

export const extractExpected = (message: string | undefined): string | null => {
  if (!message) return null;
  const match = message.match(/expected:\s*'([^']*)'/i);
  return match ? match[1] : null;
};
