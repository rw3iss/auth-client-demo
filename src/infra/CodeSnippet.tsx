import { useMemo } from 'preact/hooks';
import { CopyButton } from './CopyButton.js';

/**
 * Collapsible code-snippet block. Renders inside a <details> so it
 * defaults closed (the demo above is the focus); opening reveals the
 * highlighted code with a copy button anchored top-right.
 *
 * Highlighting is a small inline tokenizer — keywords, strings,
 * comments, JSX tags. Not a full parser; the goal is readable, not
 * IDE-accurate. For long-term snippet maintenance we could swap in
 * Shiki or Prism, but for a demo site the inline tokenizer keeps the
 * bundle small.
 */
export interface CodeSnippetProps {
    code: string;
    /** Language hint for the highlighter. Currently supports 'tsx'. */
    language?: 'tsx' | 'ts' | 'shell';
    /** Override the default summary text. */
    summary?: string;
    /** Default open. Default false. */
    defaultOpen?: boolean;
}

export function CodeSnippet(props: CodeSnippetProps) {
    const language = props.language ?? 'tsx';
    const summary = props.summary ?? 'Show code';
    // Memoize the highlighter output — `highlight()` walks the source
    // string with several regex passes. Re-running on every render is
    // wasted work because the snippet is fixed at mount; only re-tokenize
    // when `code` or `language` actually change.
    const highlighted = useMemo(() => highlight(props.code, language), [props.code, language]);
    return (
        <details class="demo-snippet" open={props.defaultOpen}>
            <summary class="demo-snippet-summary">{summary}</summary>
            <div class="demo-snippet-code-wrap">
                <CopyButton value={props.code} />
                <pre class="demo-snippet-code">
                    <code dangerouslySetInnerHTML={{ __html: highlighted }} />
                </pre>
            </div>
        </details>
    );
}

/* ───── Tiny highlighter ─────────────────────────────────────────────
 * Tokenizes in this order:
 *   1. Comments (// and slash-star)
 *   2. Strings (single, double, backtick)
 *   3. JSX tags
 *   4. Keywords
 * The order matters — once a region is wrapped in a <span>, the next
 * pass skips it via a sentinel character substitution. Crude but
 * effective and bundle-cheap. */

const KEYWORDS = new Set([
    'import', 'from', 'export', 'default', 'const', 'let', 'var', 'function',
    'return', 'if', 'else', 'async', 'await', 'new', 'class', 'interface',
    'type', 'as', 'of', 'in', 'true', 'false', 'null', 'undefined',
]);

function escapeHtml(s: string): string {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function highlight(code: string, _lang: 'tsx' | 'ts' | 'shell'): string {
    // 1. escape first so we can safely splice in <span>s
    let out = escapeHtml(code);

    // 2. multi-line comments → <span class="tok-comment">…</span>
    out = out.replace(/\/\*[\s\S]*?\*\//g, (m) => `\x00${m}\x00`);

    // 3. single-line comments
    out = out.replace(/(^|[^:'])\/\/.*$/gm, (_m, p) => `${p}\x01${_m.slice(p.length)}\x01`);

    // 4. strings: ' " ` (avoid eating placeholders we just inserted)
    out = out.replace(/(['"`])(?:\\.|(?!\1)[^\\])*\1/g, (m) => `\x02${m}\x02`);

    // 5. JSX tags <Foo …> </Foo> <Foo/>
    out = out.replace(/&lt;\/?([A-Za-z][A-Za-z0-9-]*)/g, (_m, name) => `\x03&lt;${_m.includes('/') ? '/' : ''}${name}\x03`);

    // 6. keywords
    out = out.replace(/\b([A-Za-z_]\w*)\b/g, (m) => {
        if (KEYWORDS.has(m)) return `\x04${m}\x04`;
        return m;
    });

    // Final pass: turn sentinels into spans.
    out = out
        .replace(/\x00([^\x00]+)\x00/g, '<span class="tok-comment">$1</span>')
        .replace(/\x01([^\x01]+)\x01/g, '<span class="tok-comment">$1</span>')
        .replace(/\x02([^\x02]+)\x02/g, '<span class="tok-string">$1</span>')
        .replace(/\x03([^\x03]+)\x03/g, '<span class="tok-jsx-tag">$1</span>')
        .replace(/\x04([^\x04]+)\x04/g, '<span class="tok-keyword">$1</span>');
    return out;
}
