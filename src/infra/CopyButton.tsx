import { useState } from 'preact/hooks';

/**
 * Copy-to-clipboard button used everywhere code snippets appear in the
 * demo. Falls back to selecting-the-text behavior when the clipboard
 * API is unavailable (insecure-context, ancient browser, etc.).
 *
 * Shows a 1500ms "Copied" confirmation after a successful copy via
 * a `data-copied` attribute the CSS keys off of.
 */
export interface CopyButtonProps {
    /** Text to copy. */
    value: string;
    /** Label override. Default: "Copy". */
    label?: string;
    className?: string;
}

export function CopyButton(props: CopyButtonProps) {
    const [copied, setCopied] = useState(false);

    const onClick = async () => {
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(props.value);
            } else {
                const ta = document.createElement('textarea');
                ta.value = props.value;
                ta.style.position = 'fixed';
                ta.style.opacity = '0';
                document.body.appendChild(ta);
                ta.select();
                document.execCommand('copy');
                document.body.removeChild(ta);
            }
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
        } catch {
            // ignore — user can still select the text manually
        }
    };

    return (
        <button
            type="button"
            class={`demo-copy-btn ${props.className ?? ''}`}
            onClick={onClick}
            data-copied={copied}
            aria-label="Copy to clipboard"
        >
            {copied ? (
                <>
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M6 11.4 2.6 8l-1.2 1.2L6 13.8 14.6 5.2 13.4 4z" /></svg>
                    Copied
                </>
            ) : (
                <>
                    <svg width="12" height="12" viewBox="0 0 16 16" fill="currentColor"><path d="M4 0a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h1v-1H4a1 1 0 0 1-1-1V2a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v1h1V2a2 2 0 0 0-2-2H4z" /><path d="M6 4a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V6a2 2 0 0 0-2-2H6zm0 1h6a1 1 0 0 1 1 1v8a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" /></svg>
                    {props.label ?? 'Copy'}
                </>
            )}
        </button>
    );
}
