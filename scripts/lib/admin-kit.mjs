// Is the admin UI kit (@proveanything/smartlinks-utils-ui) in what a customer loads?
//
// The kit is an admin toolset: editors, pickers, big stylesheets. A widget, container or executor bundle,
// or the public page's start-up code, must not carry it.
//
// How it is told, and why it takes two looks:
//   1. The SOURCE says who asks for it. Real imports (never type-only ones) are followed from the surface's
//      entry to every file that imports the kit. On its own this cries wolf: a shared index file that also
//      exports an admin piece "reaches" the kit although the build drops it.
//   2. The BUILT files say whether it arrived. Bundles are minified into one file with no module names and
//      mostly no source maps, but text in quotes survives. Each name a file imports is looked up in the
//      INSTALLED kit, and the phrases in that one piece (minus any the app's own source has) are looked for
//      in the bundle. Most kit modules also run a stylesheet check as they load, whose warning starts with
//      the kit's own name: that stamp in a bundle is proof by itself. Neither found = tree-shaken = silent.
// A stylesheet is never tree-shaken, so for the kit's styles.css the import is the whole answer.
//
// Limits (all but the last on the quiet side):
//   - A public page's build may strip the stamp (production mode), which leaves the phrases alone.
//   - A small kit helper with no phrase and no stamp is not seen (`codeFromLabel`, `toFaClass`; in the SDK 3
//     kit also `PrivateImage` and `PrivateVideo`).
//   - Nothing is said about scripts when the app isn't built or the kit isn't installed.
//   - Entries are the standard ones: src/<widgets|containers|executor>/index, and index.html's script.
//   - On the public page every import() counts as a lazy screen, so a CUSTOMER screen that is loaded lazily
//     and uses the kit is not seen.
//   - With the stamp alone, the files named are those that import the kit: one of them, not always each.

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { init, parse } from 'es-module-lexer';

await init;

export const ADMIN_KIT = '@proveanything/smartlinks-utils-ui';
const SDK = '@proveanything/smartlinks';
const SURFACES = ['widgets', 'containers', 'executor'];
const SOURCE_EXT = ['.ts', '.tsx', '.js', '.jsx', '.mjs'];

const isFile = (p) => statSync(p, { throwIfNoEntry: false })?.isFile() ?? false;
// The surfaces share most of their files, so each is read once.
const readBefore = new Map();
const read = (p) => { if (!readBefore.has(p)) readBefore.set(p, readFileSync(p, 'utf8')); return readBefore.get(p); };
const isKit = (spec) => spec === ADMIN_KIT || spec.startsWith(`${ADMIN_KIT}/`);

// ---- source ------------------------------------------------------------------------------------

/** Comments out, quoted text kept (so '/*' inside a glob or '//' inside a URL is not a comment). */
function withoutComments(code) {
  return code.replace(/("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (_, text) => text ?? ' ');
}

/**
 * The imports that survive compiling, type-only ones left out.
 * names: what is taken from the module; '*' = all of it; [] = imported for its effect only.
 * @returns {{ spec: string, names: string[], lazy: boolean }[]}
 */
export function realImportsOf(source) {
  const code = withoutComments(source);
  const found = [];
  for (const m of code.matchAll(/^[ \t]*(?:import|export)\b(?!\s*\()([^;'"`()=]*?)\bfrom\s*['"]([^'"\n]+)['"]/gm)) {
    const clause = m[1].trim();
    if (/^type\b(?!\s*,|\s*$)/.test(clause)) continue;
    const names = [];
    const braces = /\{([^}]*)\}/.exec(clause);
    for (const part of braces ? braces[1].split(',') : []) {
      const name = part.trim();
      if (name && !/^type\s+\w/.test(name)) names.push(name.split(/\s+as\s+/)[0]);
    }
    const outside = clause.replace(/\{[^}]*\}/, '').replace(/[\s,]+/g, ' ').trim();
    if (outside.includes('*')) names.push('*');
    else if (outside) names.push('default');
    if (names.length) found.push({ spec: m[2], names, lazy: false });
  }
  for (const m of code.matchAll(/^[ \t]*import\s*['"]([^'"\n]+)['"]/gm)) found.push({ spec: m[1], names: [], lazy: false });
  // `typeof import('x')` and `import('x').SomeType` are types, not loads.
  for (const m of code.matchAll(/(typeof\s+)?\bimport\s*\(\s*['"]([^'"\n]+)['"]\s*\)(\s*\.\s*[A-Z])?/g)) {
    if (!m[1] && !m[3]) found.push({ spec: m[2], names: ['*'], lazy: true });
  }
  return found;
}

const cssImportsOf = (css) => [...css.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/@import\s+(?:url\(\s*)?['"]([^'"]+)['"]/g)]
  .map((m) => ({ spec: m[1], names: [], lazy: false }));

function resolveSource(root, from, spec) {
  const bare = spec.replace(/[?#].*$/, '');
  const base = bare.startsWith('.') ? resolve(dirname(from), bare) : bare.startsWith('@/') ? join(root, 'src', bare.slice(2)) : null;
  if (!base) return null; // an npm package
  return [base, ...SOURCE_EXT.map((x) => base + x), ...SOURCE_EXT.map((x) => base.replace(/\.[mc]?jsx?$/, '') + x), ...SOURCE_EXT.map((x) => join(base, `index${x}`))]
    .find(isFile) ?? null;
}

/** Every file reached from `entry`, with the way there and what it takes from the kit. */
function walkSource(root, entry, followLazy) {
  const cameFrom = new Map([[entry, null]]);
  const users = [];
  const texts = [];
  for (const file of cameFrom.keys()) { // a Map hands out entries added while it is being read
    if (file.endsWith('.json')) { texts.push(read(file)); continue; } // the app's wording in other languages
    const css = file.endsWith('.css');
    if (!css && !SOURCE_EXT.some((x) => file.endsWith(x))) continue;
    const text = read(file);
    if (!css) texts.push(text);
    for (const { spec, names, lazy } of css ? cssImportsOf(text) : realImportsOf(text)) {
      if (lazy && !followLazy) continue;
      if (isKit(spec)) { users.push({ file, spec, names }); continue; }
      const next = resolveSource(root, file, spec);
      if (next && !cameFrom.has(next)) cameFrom.set(next, file);
    }
  }
  const wayTo = (file) => { const way = []; for (let f = file; f; f = cameFrom.get(f)) way.unshift(relative(root, f).replace(/\\/g, '/')); return way; };
  return { users: users.map((u) => ({ ...u, way: wayTo(u.file) })), texts };
}

// ---- the installed kit -------------------------------------------------------------------------

/** The start of a warning the kit prints about its stylesheet. Nothing else says it. */
const KIT_STAMP = `[${ADMIN_KIT}]`;

/** Text worth looking for: a phrase, or something long. One short token ("flex-start", "visibilitychange") is in React too. */
const tellsApart = (t) => t.length >= 8 && (t.includes(' ') || t.length >= 24) && /^[\x20-\x7e]+$/.test(t) && !/[\\'`"$]/.test(t)
  && !/^\.{0,2}\//.test(t) && !t.startsWith('@');

/** The kit's top-level pieces, each with its quoted text: name → string[]. Its published files are not minified. */
function openKit(kitDir) {
  let entries;
  try { entries = JSON.parse(read(join(kitDir, 'package.json'))).exports || {}; } catch { return null; }
  const modules = new Map();
  const open = (file) => {
    if (modules.has(file)) return modules.get(file);
    const mod = { code: '', pieces: new Map(), from: new Map() };
    modules.set(file, mod);
    if (!isFile(file)) return mod;
    const code = mod.code = read(file);
    for (const m of code.matchAll(/^(?:import|export)\s*\{([^}]*)\}(?:\s*from\s*['"](\.[^'"]+)['"])?/gm)) {
      for (const part of m[1].split(',')) {
        const [name, as = name] = part.trim().split(/\s+as\s+/);
        if (name) mod.from.set(as, { name, file: m[2] ? resolve(dirname(file), m[2]) : null });
      }
    }
    // A declaration at the left margin runs to the next one.
    const starts = [...code.matchAll(/^(?:export )?(?:async )?(?:function\*?|var|let|const|class) ([\w$]+)/gm)];
    starts.forEach((m, i) => mod.pieces.set(m[1], code.slice(m.index, starts[i + 1]?.index ?? code.length)));
    return mod;
  };
  // "text", and the start of `text ${...}` (a minifier keeps both as they are).
  const quoted = (code) => [...new Set([...code.matchAll(/"((?:[^"\\\n]|\\.)*)"|`([^`$\n]+)\$\{/g)].map((m) => m[1] ?? m[2] ?? ''))].filter(tellsApart);
  // A piece's own quoted text; if it has none, that of the kit pieces it uses, which come along with it.
  const textOf = (file, name, seen = new Set()) => {
    const key = `${file}\0${name}`;
    if (seen.has(key)) return [];
    seen.add(key);
    const mod = open(file);
    const code = mod.pieces.get(name);
    if (code === undefined) {
      const next = mod.from.get(name);
      return next ? textOf(next.file ?? file, next.name, seen) : [];
    }
    const own = quoted(code);
    if (own.length) return own;
    const used = new Set(code.match(/[\w$]+/g));
    for (const other of new Set([...mod.pieces.keys(), ...mod.from.keys()])) {
      if (other === name || !used.has(other)) continue;
      const text = textOf(file, other, seen);
      if (text.length) return text;
    }
    // Last, the kit's own start-up check: a module that runs it as it loads carries the kit's name.
    return /^assertStylesLoaded\(\);/m.test(mod.code) ? [KIT_STAMP] : [];
  };
  return {
    /** Quoted text of what `names` bring from this kit entry; names the kit doesn't hold (types, or handed on from another package) bring none. */
    textFor(spec, names) {
      const target = entries[`.${spec.slice(ADMIN_KIT.length)}`];
      const file = typeof target === 'string' ? target : target?.import ?? target?.default;
      if (!file) return [];
      const entry = join(kitDir, file);
      const wanted = names.includes('*') ? [...open(entry).from.keys()] : names;
      return wanted.map((name) => ({ name, text: textOf(entry, name) })).filter((p) => p.text.length);
    },
  };
}

// ---- built files -------------------------------------------------------------------------------

/** A built script and the chunks it loads, as one text. */
function builtText(files, followLazy) {
  const all = new Set(files);
  let text = '';
  for (const file of all) {
    if (!isFile(file)) continue;
    const code = read(file);
    text += `${code}\n`;
    let imports = [];
    try { [imports] = parse(code); } catch { /* a UMD file has none */ }
    for (const i of imports) {
      if (i.n?.startsWith('.') && (i.d === -1 || followLazy)) all.add(resolve(dirname(file), i.n));
    }
  }
  return text;
}

const copiesOf = (phrase, text) => text.split(phrase).length - 1;

/** Every script of the installed SDK, as one text. */
function sdkText(root) {
  const dir = join(root, 'node_modules', SDK, 'dist');
  if (!existsSync(dir)) return '';
  return readdirSync(dir, { recursive: true }).filter((f) => String(f).endsWith('.js')).map((f) => read(join(dir, String(f)))).join('\n');
}

const moduleScripts = (html) => [...html.replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script\b[^>]*>/gi)]
  .filter(([tag]) => /\btype\s*=\s*["']?module/i.test(tag))
  .map(([tag]) => /\bsrc\s*=\s*["']([^"']+)["']/i.exec(tag)?.[1])
  .filter((src) => src && !/^(https?:)?\/\//.test(src));

const firstFile = (...paths) => paths.find(isFile) ?? null;
const sourceFile = (base) => firstFile(...SOURCE_EXT.map((x) => base + x));

/** The app's own folder. Some apps run `smartlinks-doctor dist`, and the source is one level up from that. */
function appRoot(appDir) {
  if (existsSync(join(appDir, 'src'))) return appDir;
  const up = dirname(appDir);
  return basename(appDir) === 'dist' && existsSync(join(up, 'src')) ? up : null;
}

/** The surfaces a customer loads: { name, entry, built: string[], followLazy }. */
function customerSurfaces(root, manifest) {
  const dist = join(root, 'dist');
  const surfaces = [];
  for (const name of SURFACES) {
    const js = manifest[name]?.files?.js;
    const entry = sourceFile(join(root, 'src', name, 'index'));
    if (!js || !entry) continue;
    // The UMD file holds everything in one piece, so either format will do.
    const built = [js.umd, js.esm].filter((f) => typeof f === 'string').flatMap((f) => [join(dist, f), join(root, f)]).filter(isFile);
    surfaces.push({ name, entry, built, followLazy: true });
  }
  // The public page, only where admin has a page of its own. In an admin-only app index.html IS the admin.
  const entryIn = (page) => { const src = isFile(join(root, page)) && moduleScripts(read(join(root, page))).find((s) => /^\.?\/?src\//.test(s)); return src ? join(root, src) : null; };
  const adminEntry = entryIn('admin.html') ?? sourceFile(join(root, 'src', 'admin-main'));
  const publicEntry = entryIn('index.html') ?? sourceFile(join(root, 'src', 'main'));
  if (adminEntry && publicEntry && isFile(publicEntry) && publicEntry !== adminEntry) {
    const page = join(dist, 'index.html');
    const built = isFile(page) ? moduleScripts(read(page)).map((s) => join(dist, s)).filter(isFile) : [];
    surfaces.push({ name: 'public page', entry: publicEntry, built, followLazy: false });
  }
  return surfaces;
}

/**
 * Where the admin kit is in what a customer loads.
 * @returns {{ checked: string[], unbuilt: string[], found: { surface: string, file: string, way: string[], brings: string[] }[] }}
 */
export function adminKitInCustomerCode(appDir, manifest) {
  const result = { checked: [], unbuilt: [], found: [] };
  const root = appRoot(appDir);
  if (!root) return result;
  const kit = openKit(join(root, 'node_modules', ADMIN_KIT));
  for (const { name: surface, entry, built, followLazy } of customerSurfaces(root, manifest)) {
    const { users, texts } = walkSource(root, entry, followLazy);
    const scripts = users.filter((u) => !u.spec.endsWith('.css'));
    const own = texts.join('\n');
    const bundle = builtText(built, followLazy);
    // A page carries its own SDK (a bundle gets the host's), and the two share some wording, e.g. the link
    // resolver's: there a phrase counts only when it is in the page more often than the SDK alone has it.
    const sdk = scripts.length && surface === 'public page' ? sdkText(root) : '';
    const byFile = new Map();
    const report = (way, brings) => {
      const file = way[way.length - 1] ?? null;
      const hit = byFile.get(file) ?? { surface, file, way, brings: [] };
      hit.brings = [...new Set([...hit.brings, ...brings])];
      byFile.set(file, hit);
    };
    for (const { spec, names, way } of kit ? scripts : []) {
      const brings = kit.textFor(spec, names).filter(({ text }) => {
        const marks = text.filter((t) => !own.includes(t));
        return marks.length > 0 && marks.filter((t) => copiesOf(t, bundle) > copiesOf(t, sdk)).length >= marks.length / 2;
      }).map((p) => p.name);
      if (brings.length) report(way, brings);
    }
    // The kit's own name is in the bundle, yet no piece was recognised: say so, and name who asks for it.
    if (!byFile.size && bundle.includes(KIT_STAMP) && !own.includes(KIT_STAMP)) {
      for (const { names, way } of scripts) report(way, names.filter((n) => n !== '*'));
      if (!scripts.length) report([], []);
    }
    for (const { way } of users.filter((u) => u.spec.endsWith('.css'))) report(way, ['styles.css']);
    result.found.push(...byFile.values());
    (scripts.length && !(kit && built.length) ? result.unbuilt : result.checked).push(surface);
  }
  return result;
}
