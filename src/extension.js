'use strict';

const os = require('node:os');
const path = require('node:path');
const vscode = require('vscode');
const {
  buildSyntheticXptBuffer,
  lintClinicalDataset,
  parseDatasetJson,
  parseSasXptBuffer,
} = require('./parser');

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function statusClass(status) {
  if (status === 'ERROR') return 'badge-error';
  if (status === 'WARN') return 'badge-warn';
  return 'badge-pass';
}

function renderDatasetHtml(dataset, report, sourceName) {
  const previewRows = dataset.rows.slice(0, 100);
  const findingsHtml =
    report.findings.length === 0
      ? '<p class="empty-ok">All SAS V5 .xpt (8/40/200-byte) and uppercase schema checks passed with zero findings.</p>'
      : `<ul class="findings-list">${report.findings
          .map(
            (f) =>
              `<li><span class="badge ${statusClass(f.severity)}">${escapeHtml(f.ruleId)}</span> <strong>${escapeHtml(
                f.target,
              )}</strong> &mdash; ${escapeHtml(f.message)}</li>`,
          )
          .join('')}</ul>`;

  const metricsRows = report.metrics
    .map(
      (m) => `<tr>
        <td><code>${escapeHtml(m.name)}</code></td>
        <td>${escapeHtml(m.label)}</td>
        <td>${escapeHtml(m.type)}</td>
        <td>${m.nameBytes}/8</td>
        <td>${m.labelBytes}/40</td>
        <td>${m.declaredLength ?? '—'}</td>
        <td>${m.maxObservedBytes ?? '—'}/200</td>
        <td><span class="badge ${statusClass(m.status)}">${escapeHtml(m.status)}</span></td>
      </tr>`,
    )
    .join('');

  const dataHeader = dataset.columns.map((c) => `<th>${escapeHtml(c.name)}</th>`).join('');
  const dataBody =
    previewRows.length === 0
      ? `<tr><td colspan="${Math.max(1, dataset.columns.length)}">No observation rows present.</td></tr>`
      : previewRows
          .map(
            (row) =>
              `<tr>${dataset.columns
                .map((_, idx) => {
                  const val = row[idx];
                  return `<td>${val === null || val === undefined || val === '' ? '<span class="muted">NULL</span>' : escapeHtml(val)}</td>`;
                })
                .join('')}</tr>`,
          )
          .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline';" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(dataset.datasetName)} — CDISC XPT Inspector</title>
  <style>
    :root { color-scheme: dark; }
    body { margin: 0; padding: 20px 24px; background: #0f172a; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; font-size: 13px; line-height: 1.5; }
    .topbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; border-bottom: 1px solid #1e293b; padding-bottom: 14px; margin-bottom: 18px; }
    .title-block h1 { margin: 0 0 4px; font-size: 18px; font-weight: 600; }
    .muted { color: #94a3b8; }
    .pill-row { display: flex; flex-wrap: wrap; gap: 8px; }
    .pill { background: #1e293b; border: 1px solid #334155; border-radius: 999px; padding: 3px 10px; font-size: 12px; color: #cbd5e1; }
    .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 11px; font-weight: 600; letter-spacing: 0.02em; }
    .badge-pass { background: rgba(15, 118, 110, 0.25); color: #5eead4; border: 1px solid #0f766e; }
    .badge-warn { background: rgba(180, 83, 9, 0.25); color: #fcd34d; border: 1px solid #b45309; }
    .badge-error { background: rgba(185, 28, 28, 0.25); color: #fca5a5; border: 1px solid #b91c1c; }
    section { background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 14px 16px; margin-bottom: 16px; }
    h2 { margin: 0 0 10px; font-size: 14px; font-weight: 600; color: #e2e8f0; }
    .findings-list { margin: 0; padding-left: 18px; }
    .findings-list li { margin-bottom: 6px; }
    .empty-ok { margin: 0; color: #5eead4; }
    .table-wrap { overflow-x: auto; max-height: 460px; overflow-y: auto; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; }
    th, td { text-align: left; padding: 6px 10px; border-bottom: 1px solid #334155; white-space: nowrap; }
    th { position: sticky; top: 0; background: #0f172a; color: #94a3b8; font-weight: 600; }
    code { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace; color: #5eead4; }
    footer { font-size: 12px; color: #94a3b8; margin-top: 8px; }
    a { color: #14b8a6; }
  </style>
</head>
<body>
  <div class="topbar">
    <div class="title-block">
      <h1>${escapeHtml(dataset.datasetName)} <span class="badge ${statusClass(report.overallStatus)}">${escapeHtml(report.overallStatus)}</span></h1>
      <div class="muted">${escapeHtml(sourceName)} &middot; ${escapeHtml(dataset.format)}</div>
    </div>
    <div class="pill-row">
      <span class="pill">${report.variableCount} Variables</span>
      <span class="pill">${report.recordCount} Records</span>
      <span class="pill">${report.findings.length} Findings</span>
    </div>
  </div>

  <section>
    <h2>FDA Submission &amp; SAS V5 XPT Linter Findings</h2>
    ${findingsHtml}
  </section>

  <section>
    <h2>Schema &amp; Byte-Limit Audit (8-Byte Name / 40-Byte Label / 200-Byte Text)</h2>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Variable</th>
            <th>Label</th>
            <th>Type</th>
            <th>Name</th>
            <th>Label</th>
            <th>Declared</th>
            <th>Max Text</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>${metricsRows}</tbody>
      </table>
    </div>
  </section>

  <section>
    <h2>Observation Preview (${previewRows.length} of ${dataset.recordCount} rows shown)</h2>
    <div class="table-wrap">
      <table>
        <thead><tr>${dataHeader}</tr></thead>
        <tbody>${dataBody}</tbody>
      </table>
    </div>
  </section>

  <footer>
    Inspected locally with zero uploads &middot; Built by <a href="https://www.alcovra.com/tools/xpt-compliance-linter">Alcovra Clinical</a>
  </footer>
</body>
</html>`;
}

function looksLikeDatasetJson(text) {
  return text.includes('"itemGroupData"') || (text.includes('"columns"') && text.includes('"rows"'));
}

function findRangeForTarget(document, target) {
  const text = document.getText();
  const escaped = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const match = new RegExp(`"${escaped}"`).exec(text);
  if (!match) {
    return new vscode.Range(0, 0, 0, 1);
  }
  const start = document.positionAt(match.index);
  const end = document.positionAt(match.index + match[0].length);
  return new vscode.Range(start, end);
}

function toDiagnostics(report, document) {
  return report.findings.map((f) => {
    const sev =
      f.severity === 'ERROR' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning;
    const range = document ? findRangeForTarget(document, f.target) : new vscode.Range(0, 0, 0, 1);
    const diag = new vscode.Diagnostic(range, `[${f.ruleId}] ${f.target}: ${f.message}`, sev);
    diag.source = 'cdisc-xpt-lint';
    diag.code = f.ruleId;
    return diag;
  });
}

class XptViewerProvider {
  constructor(diagnostics) {
    this.diagnostics = diagnostics;
  }

  openCustomDocument(uri) {
    return { uri, dispose() {} };
  }

  async resolveCustomEditor(document, webviewPanel) {
    webviewPanel.webview.options = { enableScripts: false };
    try {
      const bytes = await vscode.workspace.fs.readFile(document.uri);
      const dataset = parseSasXptBuffer(bytes);
      const report = lintClinicalDataset(dataset);
      this.diagnostics.set(document.uri, toDiagnostics(report, null));
      webviewPanel.webview.html = renderDatasetHtml(dataset, report, path.basename(document.uri.fsPath));
    } catch (err) {
      webviewPanel.webview.html = `<!DOCTYPE html><html><body style="background:#0f172a;color:#fca5a5;font-family:sans-serif;padding:24px;"><h2>Failed to parse SAS V5 .xpt</h2><p>${escapeHtml(
        err && err.message ? err.message : String(err),
      )}</p></body></html>`;
    }
  }
}

function activate(context) {
  const diagnostics = vscode.languages.createDiagnosticCollection('cdisc-xpt-lint');
  context.subscriptions.push(diagnostics);

  const updateJsonDiagnostics = (document) => {
    if (!document || document.languageId !== 'json') return;
    const text = document.getText();
    if (!looksLikeDatasetJson(text)) {
      diagnostics.delete(document.uri);
      return;
    }
    try {
      const dataset = parseDatasetJson(text);
      const report = lintClinicalDataset(dataset);
      diagnostics.set(document.uri, toDiagnostics(report, document));
    } catch {
      diagnostics.delete(document.uri);
    }
  };

  for (const doc of vscode.workspace.textDocuments) {
    updateJsonDiagnostics(doc);
  }

  context.subscriptions.push(
    vscode.workspace.onDidOpenTextDocument(updateJsonDiagnostics),
    vscode.workspace.onDidSaveTextDocument(updateJsonDiagnostics),
    vscode.workspace.onDidChangeTextDocument((e) => updateJsonDiagnostics(e.document)),
    vscode.workspace.onDidCloseTextDocument((doc) => diagnostics.delete(doc.uri)),
  );

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider('alcovraXpt.viewer', new XptViewerProvider(diagnostics), {
      webviewOptions: { retainContextWhenHidden: true },
      supportsMultipleEditorsPerDocument: true,
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('alcovraXpt.inspectActiveFile', async (resourceUri) => {
      const targetUri = resourceUri || vscode.window.activeTextEditor?.document?.uri;
      if (!targetUri) {
        vscode.window.showInformationMessage('Open a .xpt or Dataset-JSON .json file to inspect.');
        return;
      }

      if (/\.xpt$/i.test(targetUri.fsPath)) {
        await vscode.commands.executeCommand('vscode.openWith', targetUri, 'alcovraXpt.viewer');
        return;
      }

      const rawBytes = await vscode.workspace.fs.readFile(targetUri);
      const text = Buffer.from(rawBytes).toString('utf8');
      try {
        const dataset = parseDatasetJson(text);
        const report = lintClinicalDataset(dataset);
        const doc = vscode.workspace.textDocuments.find((d) => d.uri.toString() === targetUri.toString());
        diagnostics.set(targetUri, toDiagnostics(report, doc || null));

        const panel = vscode.window.createWebviewPanel(
          'alcovraDatasetJsonReport',
          `${dataset.datasetName} — CDISC Inspector`,
          vscode.ViewColumn.Beside,
          { enableScripts: false },
        );
        panel.webview.html = renderDatasetHtml(dataset, report, path.basename(targetUri.fsPath));
      } catch (err) {
        vscode.window.showErrorMessage(
          `Not a valid CDISC Dataset-JSON file: ${err && err.message ? err.message : String(err)}`,
        );
      }
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('alcovraXpt.createSyntheticXpt', async () => {
      const folders = vscode.workspace.workspaceFolders;
      const baseDir = folders && folders.length ? folders[0].uri.fsPath : os.tmpdir();
      const targetUri = vscode.Uri.file(path.join(baseDir, 'lb-synthetic-sample.xpt'));
      const buf = buildSyntheticXptBuffer();
      await vscode.workspace.fs.writeFile(targetUri, new Uint8Array(buf));
      await vscode.commands.executeCommand('vscode.openWith', targetUri, 'alcovraXpt.viewer');
    }),
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('alcovraXpt.openBrowserTool', async () => {
      await vscode.env.openExternal(vscode.Uri.parse('https://www.alcovra.com/tools/xpt-compliance-linter'));
    }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
