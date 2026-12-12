# Timevolt Decisions

Record a decision with the exact work behind it. Later, compare the files you receive with the original list. A reviewer can open the decision JSON in the [searchable register](https://timevolt.com/business/#register) without installing software.

A typical use is an AI evaluation where the score stayed the same but the grading rule changed. Save the actual rubric, inputs, run log and review. The included example is fictional.

**Proprietary software · All rights reserved.** The public downloads contain the local helpers only. The Timevolt service code stays private. See the [license notice](https://github.com/uplinc/timevolt-decisions/blob/main/LICENSE) or email support@timevolt.com about permissions.

## Start in a browser

[Explore the register](https://timevolt.com/developers/#register). Select **Open saved records** to import decision JSON, or use **Record a decision** on the [business page](https://timevolt.com/business/). You can download a private register for later and export a spreadsheet. Keep your originals.

## Python 3.9 or later

Install the package with `python3 -m pip install timevolt-decisions`. From a source checkout, install with `python3 -m pip install .`. Run these examples in the repository root or substitute your own files.

```sh
python3 -m timevolt_decisions prepare --decision "Hold release" --reason "Grading rule changed" examples/brief.txt examples/review.txt
```

```python
from timevolt_decisions import build, save, compare

paths = ["examples/brief.txt", "examples/review.txt"]
record = build(paths, "Hold release", reason="Grading rule changed")
path = save(record)
print(path, compare(record, paths))
```

## JavaScript and Node.js 20 or later

Install [timevolt-decisions from npm](https://www.npmjs.com/package/timevolt-decisions).

```sh
npm install timevolt-decisions@0.1.2
```

From a source checkout, use `npm ci --ignore-scripts` and run `node cli.js` instead of `npx --no timevolt-decisions`.

```sh
npx --no timevolt-decisions prepare --decision "Hold release" --reason "Grading rule changed" examples/brief.txt examples/review.txt
```

```js
import { build, save, compare } from 'timevolt-decisions';
const paths = ['examples/brief.txt', 'examples/review.txt'];
const record = await build(paths, 'Hold release', 'Grading rule changed');
console.log(await save(record), await compare(record, paths));
```

Both CLIs accept `compare INDEX.json FILE...` and return exit status 0 for a complete name and content match, 1 for differences and 2 for errors. A renamed file appears as missing and extra. For a correction, add `--previous` and the prior decision filename to the prepare command. Include the full current set of files. Keep both versions.

## MCP for a local assistant

[Official MCP Registry entry](https://registry.modelcontextprotocol.io/v0.1/servers/io.github.uplinc%2Ftimevolt-decisions/versions/0.1.2) · `io.github.uplinc/timevolt-decisions`

[Download the desktop bundle](https://github.com/uplinc/timevolt-decisions/releases/download/v0.1.2/timevolt-decisions.mcpb) for a client supporting MCPB and Node.js 20+. Select the files in the extension settings. To verify the bundle, compare its SHA-256 with [the release digest](https://github.com/uplinc/timevolt-decisions/releases/download/v0.1.2/timevolt-decisions.mcpb.sha256).

For a client using standard input and output, substitute absolute paths to files you authorize the client and model to know about.

```json
{
  "mcpServers": {
    "timevolt-decisions": {
      "command": "npx",
      "args": ["-y", "timevolt-decisions@0.1.2", "mcp", "/path/to/brief.txt", "/path/to/review.txt"]
    }
  }
}
```

You can also run the installed CLI directly with `timevolt-decisions mcp FILE...`. The server uses standard input and output. It hashes only files you specify on startup. Restart after any edits. Without paths it starts with an empty set. It exposes three read-only tools.

| Tool | Result |
| --- | --- |
| `list_inputs` | Names, byte counts and SHA-256 values for the startup snapshot |
| `prepare_decision` | Supply `decision`, optional `reason` and optional `previous_sha256`. Save the returned `json` string as UTF-8, preserving its final newline. Recheck the full file hash after saving. |
| `compare_decision` | Supply the previous decision file's text as `index_json`. Inspect which files match, changed, disappeared or were added. |

The server never writes files or issues receipts. Filenames, hashes, tool inputs and results can reach your AI provider through your client. Do not use secrets, private model reasoning or confidential inputs without permission. Review what you share. A hash of predictable content can reveal information.

## Checking dates and limitations

Up to 99 files with distinct names fit alongside one decision file in a single free web receipt. The index includes file names, byte counts, SHA-256 hashes, the stated decision, an optional reason, device time and an optional hash of the prior decision file. Keep files stable while indexing. The short D- code is the first 12 hexadecimal characters of the index file hash. Use the full digest for comparison.

For an independent date, select the decision JSON **and the original files together** in the [Timevolt app](https://timevolt.com/app/). Save the full receipt and later proof updates. The free web service has limits and uses a lasting public commitment. See [terms](https://timevolt.com/terms/). Keep your key private. A recipient can [check the receipt](https://timevolt.com/check/) and compare the complete file list locally.

A local index is editable and has no independent date or signature. A verified receipt can show existence by a date. Neither proves authorization, factual accuracy, completeness of the work or the actual time of an event. An earlier hash links versions without establishing an authoritative sequence. The helpers do not call the receipt service. A commercial API remains a proposal.

## Which handoff would you try?

We are testing three proposed monthly prices. The tools above work locally. No paid service or checkout is available. Select an option to draft an email to Timevolt with the task, your role, the next date you could try it and whether the price would fit. Leave out client data, files and keys.

| Situation | Proposed pilot |
| --- | --- |
| A client wants to see which AI resolutions made it onto an invoice. | [Agency review of up to ten reports at $99](mailto:support@timevolt.com?subject=Timevolt%20A99%20%7C%20GitHub%20billing%20review) |
| A teammate needs to find the earlier quote and check the support term. | [Daily team decision history at $29](mailto:support@timevolt.com?subject=Timevolt%20H29%20%7C%20GitHub%20team%20history) |
| Your product needs to request a dated receipt that a customer can check. | [Embedded API starting at $299](mailto:support@timevolt.com?subject=Timevolt%20E299%20%7C%20GitHub%20embedded%20receipts) |

## Development

For the desktop bundle, run `npm ci --ignore-scripts` and `python3 bundle.py OUTPUT_DIRECTORY` with esbuild 0.27.4 and @anthropic-ai/mcpb 2.1.2 on PATH. Use a fresh output directory.

Use `python3 -m unittest test_python` and `npm test`. To discuss scheduled reports or API integration, visit [Timevolt for developers](https://timevolt.com/developers/). Do not include client data or keys.

<!-- mcp-name: io.github.uplinc/timevolt-decisions -->
