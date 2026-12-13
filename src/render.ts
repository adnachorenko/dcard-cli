import type { DatasetStats } from './stats.ts';

export interface RenderOptions {
  stats: DatasetStats;
  rows: Record<string, unknown>[];
  title: string;
  source: string;
  sample: number;
}

function cell(value: string): string {
  return value.replaceAll('|', '&#124;');
}

function percent(count: number, total: number): string {
  if (total === 0) return '0.0%';
  return `${((count / total) * 100).toFixed(1)}%`;
}

function truncate(value: string, max = 160): string {
  return value.length <= max ? value : `${value.slice(0, max - 3)}...`;
}

export function renderDatasetCard(options: RenderOptions): string {
  const { stats, rows, title, source, sample } = options;
  const lines: string[] = [`# ${title}`, '', `Source: \`${source}\``, '', '## Summary', ''];
  lines.push(`- Records: ${stats.total}`);
  lines.push(`- Invalid JSONL lines: ${stats.invalidLines}`);
  lines.push(`- Blank lines: ${stats.blankLines}`);
  lines.push(`- Label field: \`${stats.labelField}\``);
  lines.push(`- Unlabeled records: ${stats.unlabeled}`, '', '## Labels', '');

  const labels = Object.entries(stats.labels);
  if (labels.length === 0) lines.push('No labels found.', '');
  else {
    lines.push('| Label | Count | Share |', '| --- | ---: | ---: |');
    for (const [label, count] of labels) lines.push(`| ${cell(label)} | ${count} | ${percent(count, stats.total)} |`);
    lines.push('');
  }

  lines.push('## Fields', '');
  if (stats.fields.length === 0) lines.push('No fields found.', '');
  else {
    lines.push('| Field | Present | Missing | Types |', '| --- | ---: | ---: | --- |');
    for (const field of stats.fields) {
      const types = Object.entries(field.types).map(([kind, count]) => `${kind}:${count}`).join(', ');
      lines.push(`| ${cell(field.key)} | ${field.present} | ${field.missing} | ${cell(types)} |`);
    }
    lines.push('');
  }

  if (sample > 0 && rows.length > 0) {
    lines.push('## Samples', '');
    for (const row of rows.slice(0, sample)) {
      lines.push('```json', truncate(JSON.stringify(row)), '```', '');
    }
  }

  return `${lines.join('\n').trimEnd()}\n`;
}
