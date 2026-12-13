export type JsonRecord = Record<string, unknown>;

export interface ParsedJsonl {
  rows: JsonRecord[];
  invalidLines: number;
  blankLines: number;
}

export interface FieldStat {
  key: string;
  present: number;
  missing: number;
  types: Record<string, number>;
}

export interface DatasetStats {
  total: number;
  labelField: string;
  labels: Record<string, number>;
  unlabeled: number;
  fields: FieldStat[];
  invalidLines: number;
  blankLines: number;
}

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseJsonl(text: string): ParsedJsonl {
  const rows: JsonRecord[] = [];
  let invalidLines = 0;
  let blankLines = 0;
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed) {
      blankLines += 1;
      continue;
    }
    try {
      const value: unknown = JSON.parse(trimmed);
      if (isRecord(value)) rows.push(value);
      else invalidLines += 1;
    } catch {
      invalidLines += 1;
    }
  }
  return { rows, invalidLines, blankLines };
}

function kindOf(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}

export function computeStats(rows: JsonRecord[], labelField = 'label'): DatasetStats {
  const labels: Record<string, number> = {};
  const fields = new Map<string, { present: number; types: Record<string, number> }>();
  let unlabeled = 0;

  for (const row of rows) {
    let labeled = false;
    for (const [key, value] of Object.entries(row)) {
      const field = fields.get(key) ?? { present: 0, types: {} };
      field.present += 1;
      const kind = kindOf(value);
      field.types[kind] = (field.types[kind] ?? 0) + 1;
      fields.set(key, field);
    }
    const raw = row[labelField];
    const values = typeof raw === 'string' ? [raw] : Array.isArray(raw) ? raw : [];
    for (const item of values) {
      if (typeof item !== 'string' || !item.trim()) continue;
      labels[item.trim()] = (labels[item.trim()] ?? 0) + 1;
      labeled = true;
    }
    if (!labeled) unlabeled += 1;
  }

  const fieldStats = [...fields.entries()]
    .map(([key, value]) => ({
      key,
      present: value.present,
      missing: rows.length - value.present,
      types: Object.fromEntries(Object.entries(value.types).sort(([a], [b]) => a.localeCompare(b))),
    }))
    .sort((a, b) => a.key.localeCompare(b.key));

  return {
    total: rows.length,
    labelField,
    labels: Object.fromEntries(Object.entries(labels).sort(([a], [b]) => a.localeCompare(b))),
    unlabeled,
    fields: fieldStats,
    invalidLines: 0,
    blankLines: 0,
  };
}
