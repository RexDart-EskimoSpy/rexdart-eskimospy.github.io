// md-links.js — resolves ![alt](src) and [text](href) in chronicle page text nodes
document.addEventListener('DOMContentLoaded', () => {
  const SELECTOR = 'p, li, blockquote, td, th';

  document.querySelectorAll(SELECTOR).forEach(el => {
    // Skip if inside a skippable ancestor
    if (el.closest('pre, code, script, style, a')) return;

    let html = el.innerHTML;
    // Pass 1: images  ![alt](src)
    html = html.replace(/!\[([^\]]*)\]\(([^)]+)\)/g,
      (_, alt, src) => `<img src="${src}" alt="${alt}" loading="lazy" class="md-inline-img">`);
    // Pass 2: links  [text](href)  — text may contain already-processed <img> tags
    html = html.replace(/\[([^\]]*(?:<img[^>]*>)?[^\]]*)\]\(([^)]+)\)/g,
      (_, text, href) => {
        const ext = /^https?:\/\/|^\/\//.test(href)
          ? ' rel="noopener"' : ''; // target="_blank" removed
        return `<a href="${href}"${ext}>${text}</a>`;
      });
    el.innerHTML = html;
  });
});
