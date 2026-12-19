import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { marked } from "marked";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");
const MANUAL_MD = path.join(ROOT_DIR, "docs", "manual", "manual.md");
const MANUAL_HTML = path.join(ROOT_DIR, "docs", "manual", "manual.generated.html");
const MANUAL_PDF = path.join(ROOT_DIR, "docs", "manual", "Manual-de-Uso.pdf");
const EDGE_PATH = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";

function countPdfPages(pdfBuffer: Buffer): number {
  const latin = pdfBuffer.toString("latin1");
  const matches = latin.match(/\/Type\s*\/Page\b/g);
  return matches ? matches.length : 0;
}

async function main(): Promise<void> {
  if (!fs.existsSync(MANUAL_MD)) {
    throw new Error(`Manual source not found: ${MANUAL_MD}`);
  }
  if (!fs.existsSync(EDGE_PATH)) {
    throw new Error(`Microsoft Edge headless not found at: ${EDGE_PATH}`);
  }

  const mdContent = fs.readFileSync(MANUAL_MD, "utf-8");
  const bodyHtml = await marked.parse(mdContent);

  const html = `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8" />
  <title>Manual de Uso — DocMind Local</title>
  <style>
    @page {
      size: A4;
      margin: 22mm 20mm 22mm 20mm;
    }
    body {
      font-family: "Segoe UI", Roboto, Arial, sans-serif;
      font-size: 10.5pt;
      line-height: 1.55;
      color: #1e293b;
      margin: 0;
    }
    h1 {
      color: #0f172a;
      font-size: 20pt;
      border-bottom: 3px solid #0284c7;
      padding-bottom: 8px;
      margin-top: 0;
    }
    h2 {
      color: #0369a1;
      font-size: 14pt;
      border-bottom: 1px solid #cbd5e1;
      padding-bottom: 4px;
      margin-top: 22px;
      page-break-after: avoid;
    }
    h3 {
      color: #1e3a8a;
      font-size: 11.5pt;
      margin-top: 14px;
      page-break-after: avoid;
    }
    p, li { text-align: justify; }
    code {
      font-family: Consolas, "Courier New", monospace;
      background: #f1f5f9;
      padding: 1px 4px;
      border-radius: 3px;
      font-size: 9.2pt;
    }
    pre {
      background: #0f172a;
      color: #f8fafc;
      padding: 10px 12px;
      border-radius: 6px;
      overflow-x: auto;
      font-size: 8.8pt;
      line-height: 1.45;
      page-break-inside: avoid;
    }
    pre code {
      background: transparent;
      color: inherit;
      padding: 0;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 12px 0;
      font-size: 9.5pt;
      page-break-inside: avoid;
    }
    th, td {
      border: 1px solid #cbd5e1;
      padding: 6px 8px;
      text-align: left;
    }
    th {
      background: #e0f2fe;
      color: #0f172a;
      font-weight: 700;
    }
    hr {
      border: none;
      border-top: 1px solid #cbd5e1;
      margin: 16px 0;
    }
    .page-break {
      page-break-before: always;
    }
  </style>
</head>
<body>
  ${bodyHtml}
</body>
</html>`;

  fs.writeFileSync(MANUAL_HTML, html, "utf-8");

  const fileUrl = pathToFileURL(MANUAL_HTML).href;
  execFileSync(
    EDGE_PATH,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-pdf-header-footer",
      `--print-to-pdf=${MANUAL_PDF}`,
      fileUrl,
    ],
    { stdio: "inherit" }
  );

  // Clean up temporary HTML file
  if (fs.existsSync(MANUAL_HTML)) {
    fs.unlinkSync(MANUAL_HTML);
  }

  const pdfBytes = fs.readFileSync(MANUAL_PDF);
  const header = pdfBytes.subarray(0, 5).toString("ascii");
  const pages = countPdfPages(pdfBytes);

  if (header !== "%PDF-") {
    throw new Error(`Invalid PDF header: ${header}`);
  }
  if (pages < 4) {
    throw new Error(`Expected at least 4 pages in Manual PDF, got ${pages}`);
  }

  console.log(`Generated ${MANUAL_PDF} (${pdfBytes.length} bytes, ${pages} pages, header=${header})`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
