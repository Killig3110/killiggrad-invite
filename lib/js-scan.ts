/* Static check of the JavaScript inside an imported HTML design (lib/custom-html.ts, scripts mode only).
   Every <script> and on...="" handler is parsed with acorn (a file that doesn't parse can't be checked, so it is
   refused) and its syntax tree is searched for things an invitation never needs:
   - talking to the network or other windows: fetch, XMLHttpRequest, WebSocket, EventSource, sendBeacon, workers,
     postMessage, window.open, top/parent/opener, dynamic import();
   - leaving the page or rewriting it wholesale: location changes, document.write, <form>/<iframe>/<script> built
     from code, password fields;
   - storage and identity: cookies, localStorage, indexedDB, credentials, clipboard;
   - ways to hide any of the above from this check: eval, Function, string timers, with, computed access on
     window/document/globalThis (window["fe"+"tch"]), .constructor / __proto__ chains.
   A "block" finding means the file can't keep its JavaScript (it falls back to safe mode, no JS at all).
   "warn" findings are shown to the owner but allowed.
   This is a second wall, not the main one: whatever slips past it still runs inside the frame's sandbox and CSP
   (opaque origin, no network). Server only. */
import "server-only";
import { parse, type Node } from "acorn";
import { ancestor } from "acorn-walk";

export type JsFinding = { level: "block" | "warn"; code: string; where: string; line?: number };

const MAX_JS = 300 * 1024;
const GLOBALS = new Set(["window", "self", "globalThis", "document", "navigator", "top", "parent", "frames", "opener", "Reflect"]);
const BLOCK_IDS: Record<string, string> = {
  fetch: "network",
  XMLHttpRequest: "network",
  WebSocket: "network",
  EventSource: "network",
  RTCPeerConnection: "network",
  Request: "network",
  Worker: "worker",
  SharedWorker: "worker",
  importScripts: "worker",
  eval: "eval",
  Function: "eval",
  localStorage: "storage",
  sessionStorage: "storage",
  indexedDB: "storage",
  caches: "storage",
  cookieStore: "storage",
  top: "frames",
  parent: "frames",
  opener: "frames",
  frames: "frames",
  location: "navigate",
  open: "popup",
  postMessage: "frames",
  Reflect: "eval",
  Proxy: "eval",
};
const BLOCK_PROPS: Record<string, string> = {
  cookie: "storage",
  domain: "frames",
  write: "rewrite",
  writeln: "rewrite",
  sendBeacon: "network",
  serviceWorker: "worker",
  credentials: "storage",
  clipboard: "storage",
  constructor: "eval",
  __proto__: "eval",
  __defineGetter__: "eval",
  __defineSetter__: "eval",
  postMessage: "frames",
  location: "navigate",
  open: "popup",
  top: "frames",
  parent: "frames",
  opener: "frames",
  fetch: "network",
  localStorage: "storage",
  sessionStorage: "storage",
  indexedDB: "storage",
  eval: "eval",
};
const BAD_TAGS = /^(form|iframe|frame|script|object|embed|base|meta|link|input)$/i;
const BAD_MARKUP = /<\s*(form|iframe|frame|script|object|embed|base|meta|link)\b|<\s*input\b[^>]*password|\bon[a-z]+\s*=|javascript:/i;

type AnyNode = Node & Record<string, unknown>;
const str = (n: unknown): string | null => {
  const x = n as AnyNode | undefined;
  if (!x) return null;
  if (x.type === "Literal" && typeof x.value === "string") return x.value;
  if (x.type === "TemplateLiteral" && (x.expressions as unknown[]).length === 0) return ((x.quasis as AnyNode[])[0].value as { cooked: string }).cooked;
  return null;
};
const propName = (m: AnyNode): string | null => (m.computed ? str(m.property) : ((m.property as AnyNode).name as string));

/** Check one piece of code. where = "script 1", "onclick on <button>"... line = 1-based line within it */
function scanCode(code: string, where: string, out: JsFinding[], asHandler: boolean) {
  let ast: Node;
  try {
    ast = parse(asHandler ? `(function(event){${code}\n})` : code, { ecmaVersion: "latest", sourceType: "script", locations: true, allowReturnOutsideFunction: true });
  } catch (e) {
    out.push({ level: "block", code: "syntax", where, line: (e as { loc?: { line: number } }).loc?.line });
    return;
  }
  const add = (level: JsFinding["level"], c: string, n: Node) => out.push({ level, code: c, where, line: n.loc?.start.line });
  // Names the code declares itself (function open(){} is fine)
  const own = new Set<string>();
  ancestor(ast, {
    VariableDeclarator(n) {
      const id = (n as unknown as AnyNode).id as AnyNode;
      if (id.type === "Identifier") own.add(id.name as string);
    },
    FunctionDeclaration(n) {
      const id = (n as unknown as AnyNode).id as AnyNode | null;
      if (id) own.add(id.name as string);
    },
  });
  ancestor(ast, {
    Identifier(n, _s, anc) {
      const name = (n as unknown as AnyNode).name as string;
      const parent = anc[anc.length - 2] as AnyNode | undefined;
      // Skip property names (a.fetch is a member, handled below) and object keys
      if (parent?.type === "MemberExpression" && parent.property === n && !parent.computed) return;
      if (parent?.type === "Property" && parent.key === n && !parent.computed) return;
      if (own.has(name)) return;
      if (BLOCK_IDS[name]) add("block", BLOCK_IDS[name], n);
      // window/self/globalThis/document... only as "x.name" or 'x["name"]': passing them around or keeping them in a
      // variable (const w = self; w["fe" + "tch"]) would hide what is used from this check
      if (GLOBALS.has(name) && !BLOCK_IDS[name]) {
        const asObject = parent?.type === "MemberExpression" && parent.object === n && (!parent.computed || str(parent.property) !== null);
        if (!asObject) add("block", "hidden", n);
      }
    },
    MemberExpression(n) {
      const m = n as unknown as AnyNode;
      const obj = m.object as AnyNode;
      const p = propName(m);
      if (m.computed && p === null && ((obj.type === "Identifier" && GLOBALS.has(obj.name as string)) || obj.type === "ThisExpression")) return add("block", "hidden", n);
      if (p && BLOCK_PROPS[p] && !(p === "open" && obj.type !== "Identifier")) {
        // element.open (a <details>) or dialog.open is fine; window.open / document.open are not
        if (p === "open" && !GLOBALS.has(obj.name as string)) return;
        add("block", BLOCK_PROPS[p], n);
      }
      if (p && /^(innerHTML|outerHTML)$/.test(p)) add("warn", "html", n);
    },
    AssignmentExpression(n) {
      const a = n as unknown as AnyNode;
      const left = a.left as AnyNode;
      if (left.type === "MemberExpression" && /^(innerHTML|outerHTML|srcdoc)$/.test(propName(left) ?? "")) {
        const v = str(a.right);
        if (v !== null && BAD_MARKUP.test(v)) add("block", "markup", n);
      }
      if (left.type === "MemberExpression" && /^(href|src|action|formAction)$/.test(propName(left) ?? "")) {
        const v = str(a.right);
        if (v === null || /^\s*(javascript|data:text|vbscript)/i.test(v)) add(v === null ? "warn" : "block", "url", n);
      }
    },
    CallExpression(n) {
      const c = n as unknown as AnyNode;
      const callee = c.callee as AnyNode;
      const args = c.arguments as AnyNode[];
      const name = callee.type === "Identifier" ? (callee.name as string) : callee.type === "MemberExpression" ? propName(callee) : null;
      if ((name === "setTimeout" || name === "setInterval") && args[0] && (str(args[0]) !== null || args[0].type === "BinaryExpression")) add("block", "eval", n);
      if (name === "createElement" && args[0]) {
        const tag = str(args[0]);
        if (tag === null || BAD_TAGS.test(tag)) add("block", "element", n);
      }
      if (name === "insertAdjacentHTML" && args[1]) {
        const v = str(args[1]);
        if (v === null) add("warn", "html", n);
        else if (BAD_MARKUP.test(v)) add("block", "markup", n);
      }
      if (name === "setAttribute" && args[0]) {
        const attr = str(args[0]);
        if (attr === null || /^on|^(href|src|action|formaction|srcdoc)$/i.test(attr)) add(attr === null ? "block" : "warn", "attr", n);
      }
      if (name === "atob" || name === "fromCharCode" || name === "unescape" || name === "decodeURIComponent") add("warn", "decode", n);
    },
    NewExpression(n) {
      const callee = (n as unknown as AnyNode).callee as AnyNode;
      if (callee.type === "Identifier" && callee.name === "Function") add("block", "eval", n);
    },
    ImportExpression(n) {
      add("block", "network", n);
    },
    WithStatement(n) {
      add("block", "hidden", n);
    },
  });
}

const decode = (s: string) => s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Scan every script and handler in (already cleaned) HTML. ok = nothing blocking. */
export function scanJs(html: string): { ok: boolean; findings: JsFinding[] } {
  const out: JsFinding[] = [];
  let total = 0;
  let i = 0;
  for (const m of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)) {
    total += m[1].length;
    scanCode(m[1], `script ${++i}`, out, false);
  }
  for (const m of html.matchAll(/<([a-z][a-z0-9-]*)\b[^>]*?\s(on[a-z]+)="([^"]*)"/gi)) {
    total += m[3].length;
    scanCode(decode(m[3]), `${m[2]} <${m[1]}>`, out, true);
  }
  if (total > MAX_JS) out.push({ level: "block", code: "size", where: "all scripts" });
  // Same finding many times (e.g. 40 innerHTML) is one row
  const seen = new Set<string>();
  const findings = out.filter((f) => {
    const k = `${f.level}|${f.code}|${f.where}`;
    return seen.has(k) ? false : (seen.add(k), true);
  });
  return { ok: !findings.some((f) => f.level === "block"), findings: findings.slice(0, 40) };
}
