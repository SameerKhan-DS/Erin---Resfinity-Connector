import { useCallback, useMemo, useRef, useState } from "react";

// Token-array approach (not dangerouslySetInnerHTML) so multi-line matches
// can never produce unbalanced/broken markup — every token renders as its
// own real <span>.
const JSON_TOKEN_RE =
  /("(?:\\u[0-9a-fA-F]{4}|\\.|[^"\\])*"(?=\s*:))|("(?:\\u[0-9a-fA-F]{4}|\\.|[^"\\])*")|(\btrue\b|\bfalse\b)|(\bnull\b)|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)|([{}[\],:])|([ \t]+)|(\n)|(.)/g;

function tokenizeJson(text) {
  const tokens = [];
  let m;
  JSON_TOKEN_RE.lastIndex = 0;
  while ((m = JSON_TOKEN_RE.exec(text))) {
    const [full, key, str, bool, nul, num, punct, , nl] = m;
    if (nl) tokens.push({ nl: true });
    else if (key) tokens.push({ text: full, cls: "text-sky-300" });
    else if (str) tokens.push({ text: full, cls: "text-emerald-300" });
    else if (bool) tokens.push({ text: full, cls: "text-fuchsia-300" });
    else if (nul) tokens.push({ text: full, cls: "text-slate-400" });
    else if (num) tokens.push({ text: full, cls: "text-amber-300" });
    else if (punct) tokens.push({ text: full, cls: "text-slate-400" });
    else tokens.push({ text: full, cls: "text-slate-300" });
  }
  return tokens;
}

const XML_TOKEN_RE = /(<\?[^?]*\?>)|(<\/?[a-zA-Z0-9_:-]+)|(\/?>)|([ \t]+)|(\n)|([^<\n]+)/g;

function tokenizeXml(text) {
  const tokens = [];
  let m;
  XML_TOKEN_RE.lastIndex = 0;
  while ((m = XML_TOKEN_RE.exec(text))) {
    const [full, decl, open, gt, , nl, txt] = m;
    if (nl) tokens.push({ nl: true });
    else if (decl) tokens.push({ text: full, cls: "text-fuchsia-300" });
    else if (open) tokens.push({ text: full, cls: "text-sky-300" });
    else if (gt) tokens.push({ text: full, cls: "text-sky-300" });
    else if (txt) tokens.push({ text: full, cls: "text-emerald-300" });
    else tokens.push({ text: full, cls: "text-slate-300" });
  }
  return tokens;
}

function tokensToLines(tokens) {
  const lines = [[]];
  for (const t of tokens) {
    if (t.nl) lines.push([]);
    else lines[lines.length - 1].push(t);
  }
  return lines;
}

// Fixed row height in px (matches the leading-[20px] applied to each row) —
// virtualization math depends on every row being exactly this tall.
const LINE_HEIGHT = 20;
// Upper-bound assumption for the scroll viewport's height (matches the
// max-h-[380px] cap below). When content is shorter than this the container
// naturally shrinks and every line ends up "visible" anyway, so an
// over-estimate here is harmless — it only matters once content overflows,
// at which point the container really is this tall.
const CONTAINER_HEIGHT = 380;
const OVERSCAN = 12;

export default function CodeBlock({ code, language = "json" }) {
  const [copyState, setCopyState] = useState("idle");
  const [scrollTop, setScrollTop] = useState(0);
  const rafRef = useRef(null);

  // Tokenizing (and building the line array) is the expensive part for a
  // large document — memoize so it only re-runs when the content actually
  // changes, not on every scroll-driven re-render.
  const lines = useMemo(() => {
    if (!code) return [];
    return tokensToLines(language === "xml" ? tokenizeXml(code) : tokenizeJson(code));
  }, [code, language]);

  const handleScroll = useCallback((e) => {
    const top = e.currentTarget.scrollTop;
    // rAF-throttled: keeps scroll-driven re-renders capped at the display's
    // refresh rate instead of firing on every native scroll event.
    if (rafRef.current) return;
    rafRef.current = requestAnimationFrame(() => {
      setScrollTop(top);
      rafRef.current = null;
    });
  }, []);

  if (!code) return null;

  // Only ever render a small window of rows around the visible area —
  // however many thousands of lines the document has, the DOM node count
  // stays roughly constant. This is what actually fixes the "page hangs on
  // open" problem: without it, a 200-villa Erin response can be 5000+ lines,
  // each with several tokens, meaning tens of thousands of <span>s mounted
  // synchronously the instant the modal opens.
  const totalHeight = lines.length * LINE_HEIGHT;
  const visibleCount = Math.ceil(CONTAINER_HEIGHT / LINE_HEIGHT);
  const startIndex = Math.max(0, Math.floor(scrollTop / LINE_HEIGHT) - OVERSCAN);
  const endIndex = Math.min(lines.length, startIndex + visibleCount + OVERSCAN * 2);
  const visibleLines = lines.slice(startIndex, endIndex);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    } finally {
      setTimeout(() => setCopyState("idle"), 1500);
    }
  }

  return (
    <div className="relative rounded-lg bg-slate-900 overflow-hidden">
      <button
        onClick={copy}
        className="absolute top-2 right-2 z-10 text-[11px] font-medium px-2 py-1 rounded-md bg-slate-800/90 text-slate-300 hover:bg-slate-700 transition-colors"
      >
        {copyState === "copied" ? "Copied" : copyState === "failed" ? "Copy failed" : "Copy"}
      </button>
      <div onScroll={handleScroll} className="overflow-auto max-h-[380px] text-xs font-mono p-3">
        <div style={{ height: totalHeight, position: "relative" }}>
          <div style={{ position: "absolute", top: startIndex * LINE_HEIGHT, left: 0, right: 0 }}>
            {visibleLines.map((line, i) => (
              <div key={startIndex + i} className="flex" style={{ height: LINE_HEIGHT }}>
                <span className="select-none w-7 shrink-0 text-right pr-3 text-slate-600 leading-[20px]">
                  {startIndex + i + 1}
                </span>
                <span className="whitespace-pre leading-[20px]">
                  {line.length === 0
                    ? "\u00A0"
                    : line.map((tok, j) => (
                        <span key={j} className={tok.cls}>
                          {tok.text}
                        </span>
                      ))}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
