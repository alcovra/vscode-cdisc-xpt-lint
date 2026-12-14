# CDISC Dataset-JSON & SAS V5 `.xpt` Inspector

**Install:** [VS Code Marketplace](https://marketplace.visualstudio.com/items?itemName=alcovra.cdisc-xpt-lint) &middot; [Open VSX / Positron](https://open-vsx.org/extension/alcovra/cdisc-xpt-lint) &middot; `code --install-extension alcovra.cdisc-xpt-lint`
**Technical Paper DOI:** [10.5281/zenodo.25051431](https://doi.org/10.5281/zenodo.25051431) (`CC BY 4.0`)

Zero-dependency **VS Code** & **Posit Positron** extension to open binary **SAS V5 `.xpt`** transport files natively (including IBM mainframe float64 decoding), inspect **CDISC Dataset-JSON v1.0 / v1.1** clinical datasets, and flag **FDA submission limits** directly in your editor.

Powered by the open-source MIT [`cdisc-xpt-lint`](https://www.npmjs.com/package/cdisc-xpt-lint) engine built by **[Alcovra Clinical](https://www.alcovra.com/)**. Zero network calls, zero file uploads—everything runs locally on your workstation.

## Features

1. **Custom Read-Only `.xpt` Binary Viewer**
   Click any `.xpt` or `.XPT` file in the Explorer to render:
   - Parsed dataset member metadata (`datasetName`, record count, variable count).
   - Automatic **FDA / SAS V5 Compliance Audit** (`XPT-DS-01` 8-byte dataset name, `XPT-VAR-01` 8-byte column names, `XPT-LBL-01` 40-byte labels, `XPT-STR-01/02/03` 200-byte character ceiling, duplicate identifiers).
   - Variable schema breakdown with byte-length bars (`nameBytes`, `labelBytes`, `declaredLength`, `maxObservedBytes`).
   - Scrollable table preview of the decoded subject records (decoding big-endian IBM System/360 float64 values cleanly).

2. **Live CDISC Dataset-JSON Diagnostics (`Problems` Panel)**
   Open any CDISC Dataset-JSON (`*.json` with `itemGroupData` or `columns` + `rows`) and run **CDISC XPT Lint: Inspect & Lint Dataset-JSON / .xpt File** (or save the JSON file) to surface 8-byte, 40-byte, and 200-byte violations right inside VS Code's Problems pane plus an interactive data preview panel.

3. **Synthetic `.xpt` Generator for Testing**
   Run **CDISC XPT Lint: Generate Synthetic Sample .xpt (LB)** from the Command Palette (`Cmd+Shift+P` / `Ctrl+Shift+P`) to generate a valid binary Hematology `.xpt` file (`USUBJID`, `LBTESTCD`, `LBORRES`) with realistic synthetic rows and open it immediately.

## Commands

| Command | Description |
| :--- | :--- |
| `CDISC XPT Lint: Inspect & Lint Dataset-JSON / .xpt File` | Opens interactive schema/data inspector & publishes Problems diagnostics |
| `CDISC XPT Lint: Generate Synthetic Sample .xpt (LB)` | Writes a synthetic binary SAS V5 `.xpt` file to your workspace or temp directory |
| `CDISC XPT Lint: Open Zero-Upload Browser Linter` | Opens [alcovra.com/tools/xpt-compliance-linter](https://www.alcovra.com/tools/xpt-compliance-linter) |

## Companion Tools (`$0.00` Open Source / Free Browser Utilities)

- **VS Code Marketplace (Verified Publisher `alcovra`):** https://marketplace.visualstudio.com/items?itemName=alcovra.cdisc-xpt-lint
- **Open VSX Registry (Positron / VSCodium):** https://open-vsx.org/extension/alcovra/cdisc-xpt-lint
- **Zero-Upload Browser Inspector:** https://www.alcovra.com/tools/dataset-inspector
- **SAS V5 `.xpt` Limit Linter:** https://www.alcovra.com/tools/xpt-compliance-linter
- **CLI / CI Package (`npx cdisc-xpt-lint`):** https://www.npmjs.com/package/cdisc-xpt-lint
- **CDISC SDTM Domain Guides (`DM`, `AE`, `LB`, `VS`, ...):** https://www.alcovra.com/standards
- **Zenodo Technical Specification (`10.5281/zenodo.25051431`):** https://doi.org/10.5281/zenodo.25051431

---

Built by **Alcovra Clinical** · Self-Hosted 21 CFR Part 11 EDC & Clinical Trial eCRF Software & Mid-Study Amendment Dry-Runs · `hello@alcovra.com`
