# Markdown Studio Pro

A fast, zero-dependency split-pane Markdown editor and live previewer built with Vanilla JavaScript, featuring a custom XSS-safe Markdown parser, formatting toolbar, document templates, and one-click `.md` / `.html` / PDF export.

## Features

- **Live Split-Pane Preview**: Synchronized writing and rendered preview with `Editor`, `Split`, and `Preview` view modes.
- **Custom Markdown Engine**: Supports headings, bold, italic, strikethrough, fenced code blocks, inline code, blockquotes, tables, task lists, ordered/unordered lists, and safe links.
- **Formatting Toolbar**: Insert headings, bold, italic, code blocks, links, tables, and task lists at cursor position.
- **Document Templates**: Built-in starters for `GitHub README`, `Tech Blog Post`, and `Sprint Meeting Notes`.
- **Live Writing Telemetry**: Word count, character count, line count, and estimated reading time.
- **Multi-Format Export**: Download `.md`, export standalone `.html`, copy HTML to clipboard, or print to PDF.

## Project Structure

```text
markdown-studio-pro/
├── index.html
├── styles.css
├── app.js
├── README.md
├── LICENSE
└── .gitignore
```

## Deploy to GitHub Pages

1. Push this directory to a GitHub repository.
2. Enable **Settings -> Pages -> Deploy from a branch (`main` / `(root)`)**.

## License

Licensed under the [MIT License](LICENSE).
