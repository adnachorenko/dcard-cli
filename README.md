# dcard-cli

Build a Markdown dataset card from JSONL records. The generator counts labels, field coverage, and invalid lines, then writes a card suitable for a data folder or model repository.

## Quick start

Run the CLI directly with Node 22:

```sh
node --experimental-strip-types src/cli.ts data.jsonl --out CARD.md
```

Or use the package script:

```sh
npm run dcard -- data.jsonl --out CARD.md --title "Log archive sample"
```

The input can be a local path or an `http(s)` URL. Remote files are read with the built-in fetch API.

## Options

| Flag | Default | Description |
| --- | --- | --- |
| `--out` | `CARD.md` | Output path. Use `-` to write the card to stdout. |
| `--title` | input basename | Card title shown as the first heading. |
| `--label-field` | `label` | Top-level field used for label counts. String and string array values are supported. |
| `--sample` | `3` | Number of JSONL rows included as fenced samples. Set `0` to omit samples. |
| `-h`, `--help` | | Print usage and exit. |

## Input

Each non-empty line must be a JSON object. Blank lines are counted and skipped. Lines that fail JSON parsing or contain non-object values are reported as invalid.

```json
{"id":"a1","label":["archive","cold"],"bytes":18432,"source":"s3"}
{"id":"a2","label":"archive","bytes":9021,"source":"disk"}
{"id":"a3","label":[],"bytes":0,"source":"disk"}
```

## Output

The generated card includes a summary, a label table, a field table, and optional samples:

```md
## Summary

- Records: 3
- Invalid JSONL lines: 0
- Blank lines: 0
- Label field: `label`
- Unlabeled records: 1

## Labels

| Label | Count | Share |
| --- | ---: | ---: |
| archive | 2 | 66.7% |
| cold | 1 | 33.3% |
```

## Exit codes

- `0`: card written successfully.
- `1`: input could not be read, no valid records were found, or the output could not be written.
- `2`: invalid command-line arguments.

## Tests

```sh
npm test
```
