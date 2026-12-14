import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { computeStats, parseJsonl } from './stats.ts';
import { renderDatasetCard } from './render.ts';

export interface CliOptions {
  help: boolean;
  source: string;
  out: string;
  title: string;
  labelField: string;
  sample: number;
}

const HELP = `Usage: dcard <data.jsonl|url> [options]

Options:
  --out <path>         output path, or - for stdout (default: CARD.md)
  --title <text>       card title (default: input basename)
  --label-field <key>  field for label counts (default: label)
  --sample <count>     sample rows to include (default: 3)
  -h, --help           show this help`;

function titleFromSource(source: string): string {
  const name = source.split('/').pop() ?? 'dataset';
  if (name.endsWith('.jsonl')) return name.slice(0, -6) || 'dataset';
  if (name.endsWith('.json')) return name.slice(0, -5) || 'dataset';
  return name.replaceAll('_', ' ').replaceAll('-', ' ').trim() || 'dataset';
}

function valueAfter(argv: string[], index: number, flag: string): string {
  const value = argv[index + 1];
  if (value === undefined || value.startsWith('--')) throw new Error(`${flag} needs a value`);
  return value;
}

export function parseArgs(argv: string[]): CliOptions {
  let source = '';
  let out = 'CARD.md';
  let title = '';
  let labelField = 'label';
  let sample = 3;
  let help = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '-h' || arg === '--help') { help = true; continue; }
    if (arg === '--out') { out = valueAfter(argv, index, arg); index += 1; continue; }
    if (arg === '--title') { title = valueAfter(argv, index, arg); index += 1; continue; }
    if (arg === '--label-field') { labelField = valueAfter(argv, index, arg); index += 1; continue; }
    if (arg === '--sample') { sample = Number(valueAfter(argv, index, arg)); index += 1; continue; }
    if (arg.startsWith('-')) throw new Error(`unknown flag ${arg}`);
    if (source) throw new Error('only one input source is supported');
    source = arg;
  }

  if (help) return { help, source, out, title: title || titleFromSource(source), labelField, sample };
  if (!source) throw new Error('missing input JSONL path or URL');
  if (!Number.isInteger(sample) || sample < 0) throw new Error('--sample must be a non-negative integer');
  return { help, source, out, title: title || titleFromSource(source), labelField, sample };
}

export async function readSource(source: string): Promise<string> {
  if (source.startsWith('http://') || source.startsWith('https://')) {
    const response = await fetch(source);
    if (!response.ok) throw new Error(`fetch failed with ${response.status}`);
    return response.text();
  }
  return readFile(source, 'utf8');
}

function message(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function main(argv = process.argv.slice(2)): Promise<number> {
  let options: CliOptions;
  try {
    options = parseArgs(argv);
  } catch (error) {
    console.error(`dcard: ${message(error)}`);
    return 2;
  }
  if (options.help) {
    console.log(HELP);
    return 0;
  }
  try {
    const parsed = parseJsonl(await readSource(options.source));
    if (parsed.rows.length === 0) {
      console.error('dcard: no valid JSONL records found');
      return 1;
    }
    const stats = computeStats(parsed.rows, options.labelField);
    stats.invalidLines = parsed.invalidLines;
    stats.blankLines = parsed.blankLines;
    const card = renderDatasetCard({ stats, rows: parsed.rows, title: options.title, source: options.source, sample: options.sample });
    if (options.out === '-') process.stdout.write(card);
    else {
      await writeFile(options.out, card, 'utf8');
      console.log(`wrote ${options.out} (${stats.total} records)`);
    }
    return 0;
  } catch (error) {
    console.error(`dcard: ${message(error)}`);
    return 1;
  }
}

const entry = process.argv[1];
if (entry && import.meta.url === pathToFileURL(entry).href) {
  main().then((code) => { process.exitCode = code; });
}
