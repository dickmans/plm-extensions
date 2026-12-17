// Builds self-contained HTML pages from the Markdown documentation (CSS inline, no external requests),
// so everything can be read offline by opening dist/html/index.html in a browser.
//
// Included:
//   - the onboarding guide (this folder)                      -> dist/html/
//   - the README, CONTRIBUTING.md and claude/*.md of the repo  -> dist/html/reference/
//
// Links between the included files are rewritten to the HTML pages, links to other repository files point
// to GitHub, and images are copied to dist/html/assets.
import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync, statSync, copyFileSync } from 'node:fs';
import { dirname, join, resolve, relative, posix, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import MarkdownIt from 'markdown-it';

const HERE   = dirname(fileURLToPath(import.meta.url));
const ROOT   = resolve(HERE, '../..');
const OUT    = join(HERE, 'dist', 'html');
const GITHUB = 'https://github.com/dickmans/plm-extensions';
const BRANCH = 'main';

// node build-html.mjs --online-images : link images to GitHub instead of copying them (smaller, but they need internet)
const ONLINE_IMAGES = process.argv.includes('--online-images');

const toPosix = p => p.split(sep).join('/');
const read    = rel => readFileSync(join(ROOT, rel), 'utf8');
const title   = text => { const l = text.split(/\r?\n/).find(x => x.startsWith('# ')); return l ? l.slice(2).trim() : null; };


/* ----- SOURCES ----- */
const sources = [];

for (const f of readdirSync(HERE).filter(f => f.endsWith('.md')).sort((a, b) => (b === 'README.md') - (a === 'README.md') || a.localeCompare(b))) {
  const rel  = 'docs/onboarding/' + f;
  const text = read(rel);
  const h1   = title(text) || f;
  sources.push({
    src   : rel,
    out   : f === 'README.md' ? 'index.html' : f.replace(/\.md$/, '.html'),
    group : 'guide',
    label : f === 'README.md' ? 'Start' : h1.replace(/^Track (\d): (.)/, (m, n, c) => n + '. ' + c.toUpperCase()),
    title : h1
  });
}

const referenceFiles = ['README.md', 'CONTRIBUTING.md']
  .concat(readdirSync(join(ROOT, 'claude')).filter(f => f.endsWith('.md')).sort().map(f => 'claude/' + f));

for (const rel of referenceFiles) {
  const base = rel.split('/').pop().replace(/\.md$/, '').toLowerCase();
  sources.push({ src : rel, out : 'reference/' + base + '.html', group : 'reference', title : title(read(rel)) || rel });
}

const bySource = new Map(sources.map(s => [s.src, s]));


/* ----- MARKDOWN ----- */
const md = new MarkdownIt({ html : true, linkify : true, typographer : false });

// Heading ids like GitHub, so links such as file.md#some-heading keep working
md.core.ruler.push('heading_ids', state => {
  const used = {};
  state.tokens.forEach((token, i) => {
    if (token.type !== 'heading_open') return;
    const text = state.tokens[i + 1].children
      .filter(t => t.type === 'text' || t.type === 'code_inline').map(t => t.content).join('');
    let slug = text.toLowerCase().trim().replace(/[^\p{L}\p{N}\s_-]/gu, '').replace(/\s/g, '-');
    if (used[slug] !== undefined) slug += '-' + (++used[slug]); else used[slug] = 0;
    token.attrSet('id', slug);
  });
});

const alerts = { NOTE : 'Note', TIP : 'Tip', IMPORTANT : 'Important', WARNING : 'Warning', CAUTION : 'Caution' };


/* ----- LINK AND IMAGE REWRITING ----- */
function copyAsset(relPosix) {
  const target = join(OUT, 'assets', relPosix);
  mkdirSync(dirname(target), { recursive : true });
  copyFileSync(join(ROOT, relPosix), target);
  return 'assets/' + relPosix;
}

function rewrite(html, source) {

  const srcDir = dirname(join(ROOT, source.src));
  const outDir = posix.dirname(source.out);

  return html.replace(/\b(href|src)="([^"]*)"/g, (match, attr, value) => {

    if (!value || /^([a-z][a-z0-9+.-]*:|#|\/)/i.test(value)) return match;

    const hashAt   = value.indexOf('#');
    const pathPart = hashAt < 0 ? value : value.slice(0, hashAt);
    const hash     = hashAt < 0 ? '' : value.slice(hashAt);
    if (!pathPart) return match;

    const abs = resolve(srcDir, decodeURI(pathPart));
    const rel = toPosix(relative(ROOT, abs));
    if (rel.startsWith('..') || !existsSync(abs)) return match;

    if (attr === 'href' && bySource.has(rel)) {
      return `href="${posix.relative(outDir, bySource.get(rel).out)}${hash}"`;
    }
    if (attr === 'src' && ONLINE_IMAGES) {
      return `src="${GITHUB.replace('github.com', 'raw.githubusercontent.com')}/${BRANCH}/${rel}"`;
    }
    if (attr === 'src') {
      return `src="${posix.relative(outDir, copyAsset(rel))}"`;
    }
    const kind = statSync(abs).isDirectory() ? 'tree' : 'blob';
    return `href="${GITHUB}/${kind}/${BRANCH}/${rel}${hash}"`;

  });

}


/* ----- PAGE TEMPLATE ----- */
const tokens = readFileSync(join(HERE, 'brand.css'), 'utf8');

const css = `${tokens}
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--ad-white); color: var(--ad-black); font: 16px/24px var(--ad-font-body); }
  header.site { background: var(--ad-black); color: var(--ad-white); padding: 12px 24px; display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; }
  header.site .name { font: 700 16px/24px var(--ad-font-heading); margin-right: 16px; }
  header.site a { color: var(--ad-white); text-decoration: none; font-weight: 700; padding: 4px 0; border-bottom: 2px solid transparent; }
  header.site a:hover { border-bottom-color: var(--ad-white); }
  header.site a[aria-current="page"] { color: var(--ad-yellow); border-bottom-color: var(--ad-yellow); }
  header.site a:focus-visible { outline: 2px solid var(--ad-white); outline-offset: 2px; }
  main { max-width: 880px; margin: 0 auto; padding: 32px 24px 64px; }
  h1, h2, h3, h4 { font-family: var(--ad-font-heading); font-weight: 700; color: var(--ad-black); }
  h1 { font-size: 40px; line-height: 48px; margin: 0 0 24px; }
  h2 { font-size: 28px; line-height: 36px; margin: 48px 0 12px; }
  h3 { font-size: 20px; line-height: 28px; margin: 32px 0 8px; }
  h4 { font-size: 16px; line-height: 24px; margin: 24px 0 8px; }
  p, ul, ol { margin: 12px 0; }
  a { color: var(--ad-black); text-decoration: underline; text-underline-offset: 2px; }
  a:focus-visible { outline: 2px solid var(--ad-black); outline-offset: 2px; }
  img { max-width: 100%; height: auto; }
  code { font-family: var(--ad-font-code); font-size: 0.9em; background: var(--ad-warm-slate-100); border-radius: var(--ad-radius-small); padding: 0 4px; }
  pre { background: var(--ad-warm-slate-100); border: 1px solid var(--ad-warm-slate); border-radius: var(--ad-radius-medium); padding: 12px 16px; overflow-x: auto; margin: 16px 0; }
  pre code { background: none; padding: 0; font-size: 14px; line-height: 20px; }
  table { border-collapse: collapse; margin: 16px 0; font-size: 15px; line-height: 24px; display: block; overflow-x: auto; }
  th, td { border: 1px solid var(--ad-slate-200); padding: 4px 12px; text-align: left; vertical-align: top; }
  th { background: var(--ad-slate-100); font-weight: 700; }
  blockquote { background: var(--ad-warm-slate-100); border-radius: var(--ad-radius-medium); margin: 16px 0; padding: 4px 20px; }
  hr { border: 0; border-top: 1px solid var(--ad-warm-slate); margin: 32px 0; }
`;

function page(source, body) {

  const here = posix.dirname(source.out);
  const link = (target, label, current) =>
    `<a href="${posix.relative(here, target)}"${current ? ' aria-current="page"' : ''}>${label}</a>`;

  const nav = sources.filter(s => s.group === 'guide')
    .map(s => link(s.out, s.label, s.out === source.out)).join('')
    + link('reference/index.html', 'Reference', source.group === 'reference' || source.out === 'reference/index.html');

  return `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">`
    + `<meta name="viewport" content="width=device-width, initial-scale=1">`
    + `<title>${source.title}</title><style>${css}</style></head><body>`
    + `<header class="site"><span class="name">PLM extensions</span>${nav}</header>`
    + `<main>${body}</main></body></html>`;

}

function write(source, body) {
  const target = join(OUT, source.out);
  mkdirSync(dirname(target), { recursive : true });
  writeFileSync(target, page(source, body));
  console.log('  dist/html/' + source.out);
}


/* ----- BUILD ----- */
for (const source of sources) {

  let html = md.render(read(source.src));

  // GitHub alerts ("> [!TIP]") have no HTML equivalent in markdown-it: render them as a labelled callout
  html = html.replace(/<blockquote>\s*<p>\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\]\s*/g,
    (m, kind) => `<blockquote><p><strong>${alerts[kind]}</strong><br>`);

  write(source, rewrite(html, source));

}

const list = sources.filter(s => s.group === 'reference')
  .map(s => `- [${s.title}](${posix.relative('reference', s.out)})`).join('\n');
const reference = { out : 'reference/index.html', group : 'reference', title : 'Reference documentation' };

write(reference, md.render('# Reference documentation\n\nThe README, the contribution guide and the developer documents of the repository.\n\n' + list + '\n'));
