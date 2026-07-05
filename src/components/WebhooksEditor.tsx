import type { AppWebhook } from '@vendidit/auth-client';
import { APP_WEBHOOK_EVENTS } from '@vendidit/auth-client';

/**
 * WebhooksEditor — reusable editor for an app's outbound webhook list
 * (migration 019). Controlled: the parent owns the array (usually the
 * unsaved app form state) and persists it on save. Includes a
 * collapsible help block with the exact sample payload the server
 * POSTs, plus the Slack special-case note.
 */
export interface WebhooksEditorProps {
    webhooks: AppWebhook[];
    onChange: (webhooks: AppWebhook[]) => void;
    disabled?: boolean;
}

const SAMPLE_PAYLOAD = `{
  "event": "user.registered",
  "timestamp": "2026-06-11T01:33:00Z",
  "app": { "id": "…", "code": "wristleo", "name": "WristLeo" },
  "user": {
    "id": "…",
    "email": "new@example.com",
    "first_name": "New",
    "last_name": "User",
    "namespace": "wristleo",          // home pool
    "pools": ["wristleo", "default"]  // [home, ...tags]
  },
  "organization": {                   // present when the signup landed in an org
    "id": "…", "slug": "acme", "name": "Acme"
  },
  "registration": {
    // The request body EXACTLY as the client sent it (password
    // redacted). Extra/non-standard fields pass through verbatim:
    "email": "new@example.com",
    "first_name": "New",
    "last_name": "User",
    "app_code": "wristleo",
    "referral_code": "FRIEND50",      // ← extra client field
    "campaign": { "source": "instagram" }
  },
  "context": { "ip": "203.0.113.9", "user_agent": "…", "server": "ven-auth" }
}`;

export function WebhooksEditor(props: WebhooksEditorProps) {
    const update = (i: number, patch: Partial<AppWebhook>) => {
        props.onChange(props.webhooks.map((w, j) => (j === i ? { ...w, ...patch } : w)));
    };
    const remove = (i: number) => props.onChange(props.webhooks.filter((_, j) => j !== i));
    const add = () => props.onChange([
        ...props.webhooks,
        { name: '', url: '', events: ['user.registered'], enabled: true },
    ]);

    return (
        <div class="webhooks-editor">
            {props.webhooks.length === 0 && (
                <p class="pool-chips-empty">No webhooks configured.</p>
            )}
            {props.webhooks.map((w, i) => (
                <div key={i} class="webhook-row">
                    <div class="demo-field-row">
                        <div>
                            <input
                                class="vauth-input"
                                placeholder="Label (e.g. Slack #signups)"
                                value={w.name ?? ''}
                                disabled={props.disabled}
                                onInput={(e) => update(i, { name: (e.target as HTMLInputElement).value })}
                            />
                        </div>
                        <div class="webhook-row-controls">
                            {APP_WEBHOOK_EVENTS.map((ev) => (
                                <label key={ev} class="demo-toggle webhook-event-toggle" title={`Dispatch on ${ev}`}>
                                    <input
                                        type="checkbox"
                                        checked={w.events.includes(ev)}
                                        disabled={props.disabled}
                                        onChange={(e) => update(i, {
                                            events: (e.target as HTMLInputElement).checked
                                                ? [...w.events.filter((x) => x !== ev), ev]
                                                : w.events.filter((x) => x !== ev),
                                        })}
                                    />
                                    <span><code>{ev}</code></span>
                                </label>
                            ))}
                            <label class="demo-toggle webhook-event-toggle" title="Toggle dispatch without deleting">
                                <input
                                    type="checkbox"
                                    checked={w.enabled}
                                    disabled={props.disabled}
                                    onChange={(e) => update(i, { enabled: (e.target as HTMLInputElement).checked })}
                                />
                                <span>Enabled</span>
                            </label>
                            <button
                                type="button"
                                class="vauth-btn vauth-btn-danger vauth-btn-sm"
                                disabled={props.disabled}
                                onClick={() => remove(i)}
                            >
                                Remove
                            </button>
                        </div>
                    </div>
                    <input
                        class="vauth-input webhook-url-input"
                        placeholder="https://hooks.slack.com/services/… or any https endpoint"
                        value={w.url}
                        disabled={props.disabled}
                        onInput={(e) => update(i, { url: (e.target as HTMLInputElement).value.trim() })}
                    />
                </div>
            ))}
            <div class="demo-add-row">
                <button
                    type="button"
                    class="vauth-btn vauth-btn-secondary vauth-btn-sm"
                    disabled={props.disabled}
                    onClick={add}
                >
                    + Add webhook
                </button>
            </div>

            <details class="webhook-help">
                <summary>Sample <code>user.registered</code> payload &amp; delivery notes</summary>
                <p class="demo-hint">
                    On every <strong>new-user registration</strong> through this app, the auth-server
                    POSTs the JSON below to each enabled webhook (async, 3 attempts, 5s timeout —
                    registration never blocks or fails on a slow receiver). The{' '}
                    <code>registration</code> object carries the client's request body verbatim —
                    including any extra fields (referral codes, campaign tags, …) — with the
                    password removed. <strong>Slack:</strong> URLs under <code>hooks.slack.com</code>{' '}
                    automatically receive a Slack-formatted <code>{'{"text": …}'}</code> summary
                    instead of the raw envelope. Other receivers (n8n, Zapier, your own services)
                    get the full envelope with an <code>X-Vendidit-Event</code> header.
                </p>
                <pre class="webhook-sample"><code>{SAMPLE_PAYLOAD}</code></pre>
            </details>
        </div>
    );
}
