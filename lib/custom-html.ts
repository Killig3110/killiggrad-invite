/* Imported HTML designs ("Thiệp HTML riêng"): cleans an HTML file made elsewhere so it can be shown to guests.
   Defence in layers, this file is layer 1 of 3:
   1. Here, on the server, every time HTML comes in (import, save) and again when it is shown: an allowlist of tags
      and attributes. No <script>, no inline event handlers, no forms, iframes, objects, <base> or <meta refresh>, no
      javascript:/vbscript: links. CSS keeps only url()s pointing at inline data, Google Fonts or our own Vercel Blob.
   2. app/frame/route.ts serves it with its own CSP: default-src 'none', no scripts at all, and the CSP "sandbox"
      directive, so even opened directly it runs in an opaque origin without cookies or storage.
   3. The invite shows it in <iframe sandbox> (no allow-scripts, no allow-same-origin): it can't reach the page
      around it, the guest's link token, or the admin's session.
   Two modes:
   - safe (default, and the only mode for friends' accounts): no JavaScript at all. Effects made with CSS still work.
     Files that hide content until a script adds a class (".reveal.visible", ".cover.hide"...) get a small CSS fix
     (noJsFix) so the content shows anyway.
   - scripts (main admin only, opt-in): the file's own inline scripts and on...="" handlers are kept so its intro,
     countdown and animations work. They still run only inside the sandbox above: opaque origin (no cookies, no
     storage, no access to the site or the page around it), no network (default-src 'none', no connect-src), no
     external scripts, no forms, no top-level navigation. The script's author is the invite's owner, so what it can
     see (the invite and this guest's name and link) is nothing they don't already have.
   Server only. */
import "server-only";
import sanitizeHtml from "sanitize-html";
import { scanJs, type JsFinding } from "./js-scan";

export const MAX_CUSTOM_BYTES = 4 * 1024 * 1024; // Vercel's request limit is 4.5 MB

const BLOB_HOST = /^https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\//i;
const FONT_CSS = /^https:\/\/fonts\.googleapis\.com\/css2?\?/i;
const FONT_FILE = /^https:\/\/fonts\.gstatic\.com\//i;
const DATA_IMAGE = /^data:image\/(png|jpe?g|gif|webp|avif|svg\+xml)[;,]/i;
const DATA_FONT = /^data:(font\/[a-z0-9.+-]+|application\/(font-woff2?|x-font-[a-z]+|vnd\.ms-fontobject))[;,]/i;

const HTML_TAGS = [
  "html", "head", "body", "title", "meta", "link", "style",
  "main", "header", "footer", "nav", "section", "article", "aside", "div", "span", "p", "br", "hr", "center",
  "h1", "h2", "h3", "h4", "h5", "h6", "b", "strong", "i", "em", "u", "s", "del", "ins", "small", "big", "mark",
  "sub", "sup", "blockquote", "q", "cite", "pre", "code", "kbd", "abbr", "time", "address", "figure", "figcaption",
  "img", "picture", "ul", "ol", "li", "dl", "dt", "dd", "table", "thead", "tbody", "tfoot", "tr", "th", "td",
  "caption", "colgroup", "col", "a", "button", "label", "input", "details", "summary", "font", "wbr",
];
// Lower case: the HTML parser restores the SVG camelCase names (lineargradient -> linearGradient) by itself
const SVG_TAGS = [
  "svg", "g", "path", "circle", "ellipse", "rect", "line", "polyline", "polygon", "text", "tspan", "textpath",
  "defs", "lineargradient", "radialgradient", "stop", "clippath", "mask", "pattern", "symbol", "use", "desc",
  "marker", "filter", "fegaussianblur", "feoffset", "feblend", "fecolormatrix", "femerge", "femergenode",
  "feflood", "fecomposite", "fedropshadow", "feturbulence", "fedisplacementmap", "femorphology",
];
const SVG_CAMEL = ["textPath", "linearGradient", "radialGradient", "clipPath", "feGaussianBlur", "feOffset", "feBlend", "feColorMatrix", "feMerge", "feMergeNode", "feFlood", "feComposite", "feDropShadow", "feTurbulence", "feDisplacementMap", "feMorphology"];
const SVG_ATTRS_CAMEL = ["viewBox", "preserveAspectRatio", "gradientUnits", "gradientTransform", "spreadMethod", "stdDeviation", "markerWidth", "markerHeight", "refX", "refY", "markerUnits", "patternUnits", "patternContentUnits", "patternTransform", "maskUnits", "maskContentUnits", "clipPathUnits", "filterUnits", "primitiveUnits", "textLength", "lengthAdjust", "startOffset", "baseFrequency", "numOctaves", "xChannelSelector", "yChannelSelector", "pathLength"];
const COMMON_ATTRS = [
  "class", "id", "style", "title", "lang", "dir", "role", "hidden", "tabindex", "aria-*", "data-*",
  "width", "height", "align", "valign", "bgcolor", "color", "face", "size", "border", "cellpadding", "cellspacing",
];
const SVG_ATTRS = [
  "viewbox", "xmlns", "xmlns:xlink", "version", "fill", "fill-opacity", "fill-rule", "stroke", "stroke-width",
  "stroke-linecap", "stroke-linejoin", "stroke-dasharray", "stroke-dashoffset", "stroke-opacity",
  "stroke-miterlimit", "opacity", "d", "cx", "cy", "r", "rx", "ry", "x", "y", "x1", "y1", "x2", "y2", "dx", "dy",
  "fx", "fy", "points", "transform", "preserveaspectratio", "offset", "stop-color", "stop-opacity",
  "gradientunits", "gradienttransform", "spreadmethod", "font-size", "font-family", "font-weight", "font-style",
  "text-anchor", "dominant-baseline", "alignment-baseline", "letter-spacing", "clip-path", "clip-rule", "mask",
  "filter", "stddeviation", "in", "in2", "result", "mode", "values", "type", "flood-color", "flood-opacity",
  "operator", "k1", "k2", "k3", "k4", "markerwidth", "markerheight", "refx", "refy", "orient", "markerunits",
  "patternunits", "patterncontentunits", "patterntransform", "maskunits", "maskcontentunits", "clippathunits",
  "filterunits", "primitiveunits", "textlength", "lengthadjust", "startoffset", "visibility", "display",
  "vector-effect", "basefrequency", "numoctaves", "seed", "scale", "xchannelselector", "ychannelselector",
  "radius", "paint-order", "pathlength", "href", "xlink:href",
];

/** Clean one piece of CSS (a <style> block or a style="" attribute). Layer 2's CSP blocks the same things again. */
export function cleanCss(css: string): string {
  return (
    css
      // CSS escapes that spell letters or ( : / are how url( and expression( get disguised: write them out plainly
      .replace(/\\([0-9a-f]{1,6})\s?/gi, (m, hex: string) => {
        const c = String.fromCodePoint(Math.min(parseInt(hex, 16), 0x10ffff));
        return /[a-z(:\/]/i.test(c) ? c : m;
      })
      .replace(/\\([a-z(:\/])/gi, "$1")
      .replace(/<\/?\s*style/gi, "") // can't close the <style> element early
      // @import "x"; @import 'x'; @import url(x); @import url("x") ... (quoted URLs may contain ";", e.g. Google Fonts)
      .replace(/@import\s+(?:url\(\s*)?(?:"([^"]*)"|'([^']*)'|([^"')\s;]+))\s*\)?[^;]*;?/gi, (_m, a?: string, b?: string, c?: string) => {
        const href = (a ?? b ?? c ?? "").trim();
        return FONT_CSS.test(href) ? `@import url("${href.replace(/["\n\r]/g, "")}");` : "";
      })
      .replace(/url\(\s*(["']?)([\s\S]*?)\1\s*\)/gi, (_m, _q, raw: string) => {
        const v = raw.trim();
        // https and relative paths stay so the import screen can offer to replace them; the frame's CSP still only
        // loads data:, Google Fonts and our Blob. Every other scheme (javascript:, http:, file:...) goes.
        const relative = !/^[a-z][a-z0-9+.-]*:/i.test(v) && !v.startsWith("//");
        const ok = relative || DATA_IMAGE.test(v) || DATA_FONT.test(v) || /^https:\/\//i.test(v);
        return ok ? `url("${v.replace(/["\n\r]/g, "")}")` : "none";
      })
      .replace(/expression\s*\(|-moz-binding|behavior\s*:|javascript\s*:|vbscript\s*:/gi, "")
  );
}

/** Classes a script typically adds to show (or hide) something once the page has loaded or the guest has tapped */
const STATE_CLASSES = "visible|is-visible|show|shown|active|is-active|in|revealed|reveal-in|aos-animate|animated|animate|loaded|ready|done|open|opened|hide|hidden|closed|gone";

/** For safe mode: copy rules like ".reveal.visible{...}" or "#cover.hide{...}" to ".reveal{...}" / "#cover{...}", so
    the state the script would have set is the state the page starts in. Exported for tests. */
export function noJsFix(css: string): string {
  const out: string[] = [];
  const state = new RegExp(`((?:[.#][\\w-]+)+?)\\.(?:${STATE_CLASSES})(?![\\w-])`, "g");
  for (const m of css.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
    const sel = m[1].trim();
    if (sel.startsWith("@") || /^(from|to|\d+%)/.test(sel)) continue;
    const fixed = sel
      .split(",")
      .map((x) => x.trim())
      .filter((x) => state.test(x) && !(state.lastIndex = 0))
      .map((x) => x.replace(state, "$1"));
    if (fixed.length) out.push(`${fixed.join(",")}{${m[2]}}`);
  }
  return out.join("\n");
}

export type CleanOptions = { scripts?: boolean };

export type CleanResult = {
  html: string;
  /** What was taken out, for the import screen: counts by kind */
  removed: Record<string, number>;
  /** Images that won't load (other websites, or files on the owner's computer): the owner can replace them */
  externalImages: string[];
  /** Whether the result keeps the file's JavaScript (asked for, and the scan found nothing blocking) */
  scripts: boolean;
  /** Scan of the JavaScript (lib/js-scan.ts), when scripts mode was asked for */
  js?: { ok: boolean; findings: JsFinding[] };
};

/** Clean an uploaded HTML document. Never throws on bad HTML: the parser is lenient. */
export function cleanCustomHtml(input: string, opts: CleanOptions = {}): CleanResult {
  if (opts.scripts === true) {
    // Keep the JavaScript only if the scan finds nothing blocking; otherwise the safe version, with the findings
    const withJs = cleanOnce(input, true);
    const js = scanJs(withJs.html);
    return js.ok ? { ...withJs, js } : { ...cleanOnce(input, false), js };
  }
  return cleanOnce(input, false);
}

function cleanOnce(input: string, scriptsOn: boolean): CleanResult {
  const removed: Record<string, number> = {};
  const count = (k: string) => (removed[k] = (removed[k] ?? 0) + 1);
  const external = new Set<string>();
  // Images that won't load from the frame (other websites, or files next to the HTML on the owner's computer) stay
  // as they are and are listed, so the owner can replace each with an upload. The frame's CSP blocks them meanwhile.
  const imgSrc = (src: string | undefined) => {
    const v = (src ?? "").trim();
    if (v && !DATA_IMAGE.test(v) && !BLOB_HOST.test(v) && !v.startsWith("{{")) external.add(v.slice(0, 500));
    return v;
  };
  /* Every element: CSS in style="" cleaned, and no {{qr}} inside an attribute ({{qr}} becomes an <img> tag, which
     only belongs in text; inside a quoted attribute it would break the markup) */
  const base = (attribs: Record<string, string>) => {
    const out: Record<string, string> = {};
    for (const [k, v] of Object.entries(attribs)) out[k] = v.replace(/\{\{\s*qr\s*\}\}/gi, "");
    if (out.style) out.style = cleanCss(out.style);
    return out;
  };
  // Count what gets dropped (shown to the owner so nothing disappears silently)
  const scripts = input.match(/<script\b/gi)?.length ?? 0;
  const handlers = input.match(/\son[a-z]+\s*=/gi)?.length ?? 0;
  if (!scriptsOn && scripts) removed.script = scripts;
  if (!scriptsOn && handlers) removed.handler = handlers;

  const html = sanitizeHtml(input.slice(0, MAX_CUSTOM_BYTES), {
    // "form" is listed only so exclusiveFilter can drop it with everything inside (the site's own guestbook replaces it).
    // SVG tags in both cases: the parser keeps camelCase inside <svg>.
    allowedTags: [...HTML_TAGS, ...SVG_TAGS, ...SVG_CAMEL, "form", "audio", "source", ...(scriptsOn ? ["script"] : [])],
    allowVulnerableTags: true, // <style> (and <script> in scripts mode) on purpose; CSS goes through cleanCss below
    nonTextTags: [...(scriptsOn ? [] : ["script"]), "textarea", "option", "noscript", "iframe", "object", "embed", "template", "xmp", "noembed", "noframes"],
    allowedAttributes: {
      "*": [...COMMON_ATTRS, ...SVG_ATTRS, ...SVG_ATTRS_CAMEL, ...(scriptsOn ? ["on*"] : [])],
      script: [],
      audio: ["src", "loop", "controls", "preload"],
      source: ["src", "type"],
      a: ["href", "target", "rel", "name"],
      img: ["src", "alt", "loading", "decoding"],
      meta: ["charset", "name", "content"],
      link: ["rel", "href", "crossorigin"],
      input: ["type", "checked", "name", "value", "disabled"],
      label: ["for"],
      button: ["type"],
      td: ["colspan", "rowspan"],
      th: ["colspan", "rowspan", "scope"],
      col: ["span"],
      ol: ["start", "reversed"],
      time: ["datetime"],
      details: ["open"],
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowedSchemesByTag: { img: ["https", "data"] },
    allowedSchemesAppliedToAttributes: ["href", "src", "cite", "xlink:href"],
    allowProtocolRelative: false,
    parser: { lowerCaseAttributeNames: true, lowerCaseTags: true },
    exclusiveFilter: (frame) => {
      const a = frame.attribs;
      if (frame.tag === "meta") return !(a.charset || (a.name ?? "").toLowerCase() === "viewport");
      if (frame.tag === "link") {
        const keep = /^(stylesheet|preconnect)$/i.test(a.rel ?? "") && (FONT_CSS.test(a.href ?? "") || /^https:\/\/fonts\.(googleapis|gstatic)\.com\/?$/i.test(a.href ?? ""));
        if (!keep) count("link");
        return !keep;
      }
      if (frame.tag === "input") return !/^(checkbox|radio)$/i.test(a.type ?? "");
      if (frame.tag === "form") return !!count("form");
      return false;
    },
    transformTags: {
      "*": (tagName, attribs) => {
        const out = base(attribs);
        // SVG references may only point inside the document (#id)
        if (tagName !== "a" && tagName !== "link") for (const k of ["href", "xlink:href"]) if (out[k] !== undefined && !out[k].trim().startsWith("#")) delete out[k];
        return { tagName, attribs: out };
      },
      a: (tagName, attribs) => {
        const out = base(attribs);
        const href = (out.href ?? "").trim();
        const inPage = href.startsWith("#") || href === "" || href.startsWith("{{");
        return { tagName, attribs: inPage ? out : { ...out, target: "_blank", rel: "noopener noreferrer" } };
      },
      img: (tagName, attribs) => ({ tagName, attribs: { ...base(attribs), src: imgSrc(attribs.src), loading: attribs.loading === "eager" ? "eager" : "lazy" } }),
      button: (tagName, attribs) => ({ tagName, attribs: { ...base(attribs), type: "button" } }),
    },
    onOpenTag: (name) => {
      if (["iframe", "object", "embed", "base", "frame", "frameset", "applet"].includes(name)) count(name);
    },
  });
  // sanitize-html passes <style> text through untouched: clean it here (it can't contain "</style" any more)
  let styled = html.replace(/(<style\b[^>]*>)([\s\S]*?)(<\/style>)/gi, (_m, open: string, css: string, close: string) => open + cleanCss(css) + close);
  if (!scriptsOn && scripts) {
    const fix = noJsFix([...styled.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((m) => m[1]).join("\n"));
    if (fix) {
      const tag = `<style data-kg="no-js">${cleanCss(fix)}</style>`;
      styled = /<\/head>/i.test(styled) ? styled.replace(/<\/head>/i, `${tag}</head>`) : tag + styled;
    }
  }
  // CSS images that won't load from the frame, listed like <img> ones above
  for (const m of styled.matchAll(/url\((?:"([^"]+)"|&quot;(.+?)&quot;)\)/gi)) {
    const v = (m[1] ?? m[2]).replace(/&amp;/g, "&");
    if (!v.startsWith("#") && !v.startsWith("{{") && !DATA_IMAGE.test(v) && !DATA_FONT.test(v) && !FONT_FILE.test(v) && !BLOB_HOST.test(v) && !FONT_CSS.test(v)) external.add(v.slice(0, 500));
  }
  return { html: styled.trim(), removed, externalImages: [...external].slice(0, 50), scripts: scriptsOn };
}

/** Swap an external image URL for an uploaded one (only Blob URLs are accepted as the new value) */
export function replaceImage(html: string, from: string, to: string): string {
  if (!BLOB_HOST.test(to) || !from) return html;
  return html.split(from).join(to);
}

/** URLs of our own Blob files used by a design (so the photo cleanup keeps them) */
export function blobUrlsIn(html: string): string[] {
  return [...new Set([...html.matchAll(/https:\/\/[a-z0-9-]+\.public\.blob\.vercel-storage\.com\/[^"')\s<>]+/gi)].map((m) => m[0]))];
}
