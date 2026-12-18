(() => {
  const STORAGE_KEY = "markdown_studio_pro_doc_v1";

  const TEMPLATES = {
    readme: `# Project Name

> A concise one-line description of what this project does.

## Features

- [x] Zero-dependency static architecture
- [x] Responsive dark-mode UI
- [ ] Automated CI deployment

## Quick Start

\`\`\`bash
git clone https://github.com/username/project-name.git
cd project-name
\`\`\`

## Tech Stack

| Layer | Choice |
| --- | --- |
| Markup | HTML5 |
| Styling | CSS3 Grid |
| Logic | Vanilla ES6+ |

---
Built with **Markdown Studio Pro**.`,
    blog: `# Why Vanilla JavaScript Still Wins for Focused Tools

Modern frameworks are powerful, yet **zero-build static apps** remain unbeatable for speed and portability.

## Key Advantages

1. Instant cold start with zero bundler overhead
2. Effortless hosting on **GitHub Pages**
3. Long-term maintainability without dependency churn

> Simplicity is prerequisite to reliability. — Edsger W. Dijkstra

\`\`\`js
const greet = (name) => \`Hello, \${name}!\`;
console.log(greet("Developer"));
\`\`\``,
    notes: `# Sprint #14 Sync Notes

**Date:** 2026-12-18  
**Attendees:** Engineering, Design, Product

## Decisions

- Ship v1.2 dashboard metrics by Friday
- Defer SSO migration to Sprint #15

## Action Items

- [x] Finalize API schema contract
- [ ] Add unit tests for CSV exporter
- [ ] Update deployment checklist`
  };

  const els = {
    editor: document.getElementById("editor"),
    preview: document.getElementById("preview"),
    workspace: document.getElementById("workspace"),
    templateSelect: document.getElementById("templateSelect"),
    viewBtns: document.querySelectorAll(".view-btn"),
    copyHtmlBtn: document.getElementById("copyHtmlBtn"),
    downloadMdBtn: document.getElementById("downloadMdBtn"),
    downloadHtmlBtn: document.getElementById("downloadHtmlBtn"),
    printPdfBtn: document.getElementById("printPdfBtn"),
    statWords: document.getElementById("statWords"),
    statChars: document.getElementById("statChars"),
    statLines: document.getElementById("statLines"),
    statReadTime: document.getElementById("statReadTime"),
    saveStatus: document.getElementById("saveStatus")
  };

  function escapeHtml(str) {
    return str
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function sanitizeUrl(url) {
    const trimmed = url.trim();
    if (/^(https?:\/\/|mailto:|#)/i.test(trimmed)) return trimmed;
    return "#";
  }

  function parseInline(text) {
    let out = escapeHtml(text);
    const codeTokens = [];
    out = out.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.push(`<code>${code}</code>`) - 1;
      return `@@CODE_${idx}@@`;
    });

    out = out.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
      const safe = sanitizeUrl(url);
      return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");

    out = out.replace(/@@CODE_(\d+)@@/g, (_, idx) => codeTokens[Number(idx)]);
    return out;
  }

  function parseMarkdown(md) {
    const lines = md.replace(/\r\n/g, "\n").split("\n");
    const html = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      if (/^```/.test(line.trim())) {
        const lang = escapeHtml(line.trim().slice(3).trim());
        const codeLines = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          codeLines.push(escapeHtml(lines[i]));
          i++;
        }
        html.push(`<pre><code class="lang-${lang}">${codeLines.join("\n")}</code></pre>`);
        i++;
        continue;
      }

      if (/^---+$/.test(line.trim())) {
        html.push("<hr />");
        i++;
        continue;
      }

      const headingMatch = line.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        html.push(`<h${level}>${parseInline(headingMatch[2])}</h${level}>`);
        i++;
        continue;
      }

      if (/^>\s?/.test(line)) {
        const quoteLines = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          quoteLines.push(parseInline(lines[i].replace(/^>\s?/, "")));
          i++;
        }
        html.push(`<blockquote>${quoteLines.join("<br />")}</blockquote>`);
        continue;
      }

      if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|/.test(lines[i + 1])) {
        const splitCells = (row) =>
          row
            .trim()
            .replace(/^\|/, "")
            .replace(/\|$/, "")
            .split("|")
            .map((c) => c.trim());

        const headers = splitCells(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim() !== "") {
          rows.push(splitCells(lines[i]));
          i++;
        }
        const thead = `<thead><tr>${headers.map((h) => `<th>${parseInline(h)}</th>`).join("")}</tr></thead>`;
        const tbody = `<tbody>${rows
          .map((r) => `<tr>${r.map((c) => `<td>${parseInline(c)}</td>`).join("")}</tr>`)
          .join("")}</tbody>`;
        html.push(`<table>${thead}${tbody}</table>`);
        continue;
      }

      if (/^\s*[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*]\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*[-*]\s+/, "");
          const taskMatch = itemText.match(/^\[( |x|X)\]\s+(.*)$/);
          if (taskMatch) {
            const checked = taskMatch[1].toLowerCase() === "x" ? "checked" : "";
            items.push(
              `<li class="task-item"><input type="checkbox" disabled ${checked} /> ${parseInline(
                taskMatch[2]
              )}</li>`
            );
          } else {
            items.push(`<li>${parseInline(itemText)}</li>`);
          }
          i++;
        }
        html.push(`<ul>${items.join("")}</ul>`);
        continue;
      }

      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
          items.push(`<li>${parseInline(itemText)}</li>`);
          i++;
        }
        html.push(`<ol>${items.join("")}</ol>`);
        continue;
      }

      if (line.trim() === "") {
        i++;
        continue;
      }

      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() !== "" &&
        !/^(#{1,3}\s|>|```|---+$|\s*[-*]\s|\s*\d+\.\s)/.test(lines[i])
      ) {
        paraLines.push(parseInline(lines[i]));
        i++;
      }
      html.push(`<p>${paraLines.join("<br />")}</p>`);
    }

    return html.join("\n");
  }

  function updateStats(text) {
    const words = text.trim() ? text.trim().split(/\s+/).length : 0;
    const chars = text.length;
    const lines = text ? text.split(/\r\n|\r|\n/).length : 0;
    const readMin = Math.max(1, Math.ceil(words / 200));

    els.statWords.textContent = `${words} words`;
    els.statChars.textContent = `${chars} chars`;
    els.statLines.textContent = `${lines} lines`;
    els.statReadTime.textContent = words === 0 ? "0 min read" : `${readMin} min read`;
  }

  function render() {
    const md = els.editor.value;
    els.preview.innerHTML = parseMarkdown(md);
    updateStats(md);
    localStorage.setItem(STORAGE_KEY, md);
    els.saveStatus.textContent = "Autosaved locally";
  }

  function insertSnippet(type) {
    const ta = els.editor;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    const selected = ta.value.slice(start, end) || "text";

    const map = {
      h1: `# ${selected}`,
      h2: `## ${selected}`,
      bold: `**${selected}**`,
      italic: `*${selected}*`,
      strike: `~~${selected}~~`,
      code: `\`${selected}\``,
      codeblock: `\n\`\`\`js\n${selected}\n\`\`\`\n`,
      quote: `> ${selected}`,
      list: `- ${selected}`,
      task: `- [ ] ${selected}`,
      link: `[${selected}](https://example.com)`,
      table: `\n| Column 1 | Column 2 |\n| --- | --- |\n| Value A | Value B |\n`
    };

    const replacement = map[type] ?? selected;
    ta.setRangeText(replacement, start, end, "end");
    ta.focus();
    render();
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function bindEvents() {
    els.editor.addEventListener("input", render);

    document.querySelectorAll("[data-md]").forEach((btn) => {
      btn.addEventListener("click", () => insertSnippet(btn.dataset.md));
    });

    els.viewBtns.forEach((btn) => {
      btn.addEventListener("click", () => {
        els.viewBtns.forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        els.workspace.className = `workspace view-${btn.dataset.view}`;
      });
    });

    els.templateSelect.addEventListener("change", () => {
      const key = els.templateSelect.value;
      if (!key || !TEMPLATES[key]) return;
      els.editor.value = TEMPLATES[key];
      els.templateSelect.value = "";
      render();
    });

    els.copyHtmlBtn.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(els.preview.innerHTML);
        els.saveStatus.textContent = "HTML copied!";
      } catch {
        alert("Clipboard copy failed in this browser context.");
      }
    });

    els.downloadMdBtn.addEventListener("click", () => {
      downloadFile("document.md", els.editor.value, "text/markdown;charset=utf-8");
    });

    els.downloadHtmlBtn.addEventListener("click", () => {
      const doc = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<title>Exported Markdown</title>
<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:2rem auto;padding:0 1rem;line-height:1.65;color:#111}pre,code{background:#f4f4f5;border-radius:5px}pre{padding:1rem;overflow:auto}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ddd;padding:.5rem}</style>
</head>
<body>${els.preview.innerHTML}</body>
</html>`;
      downloadFile("document.html", doc, "text/html;charset=utf-8");
    });

    els.printPdfBtn.addEventListener("click", () => window.print());
  }

  els.editor.value = localStorage.getItem(STORAGE_KEY) ?? TEMPLATES.readme;
  bindEvents();
  render();
})();
