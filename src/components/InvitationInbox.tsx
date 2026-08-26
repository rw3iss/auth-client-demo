import { useEffect, useState } from 'preact/hooks';
import {
    useAuthReady,
    useIsAuthenticated,
    useUser,
    useListMyInvitations,
    useAcceptInvitation,
    useDeclineInvitation,
    useSwitchOrg,
} from '@rw3iss/auth-client/preact';
import type { InvitationRecord, Organization } from '@rw3iss/auth-client';
import { demoConfig } from '../auth-client-config.js';
import { formatTimestamp } from '../infra/format.js';

/**
 * InvitationInbox — the INVITEE side of organization invitations, wired
 * to the three SDK actions that make up the entire surface:
 *
 *   useListMyInvitations() → client.account.listMyInvitations()
 *   useAcceptInvitation()  → client.account.acceptInvitation(invitationId)
 *   useDeclineInvitation() → client.account.declineInvitation(invitationId)
 *
 * THE THING THIS PAGE EXISTS TO EXPLAIN. The invitation email links to
 * `{yourApp}/auth/accept-invite?code=…&token=…`, and a reader naturally
 * assumes there is an endpoint that swallows those two values. There is
 * not — not on the invitee side. Acceptance is AUTHENTICATED and keyed
 * on the invitation's id, and the server checks that the invitation's
 * email matches the caller's own. Wire an `/auth/accept-invite` route
 * expecting a code-for-membership exchange and it will look broken while
 * behaving exactly as designed, which is the worst kind of bug to chase.
 *
 * See the callout at the top of the render for where `code` / `token`
 * ARE consumed (registration), and what the landing route should do.
 *
 * Distinct from the SDK's `<InvitationsList>`, which is the drop-in
 * component for this job. Same three calls; this one shows their
 * arguments, their return values, and the states in between.
 */

interface RowOutcome {
    kind: 'accepted' | 'declined' | 'error';
    /** Organization returned by accept — the server's own record, not
     *  the (optional) one embedded in the invitation. */
    org?: Organization | null;
    /** Whether the follow-up switchOrg() ran, and how it went. */
    switched?: 'ok' | 'failed' | 'skipped';
    message?: string;
}

/** The `code` + `token` this page was opened with, if any. Read once. */
function inviteParamsFromUrl(): { code: string; token: string } {
    if (typeof window === 'undefined') return { code: '', token: '' };
    const p = new URLSearchParams(window.location.search);
    return { code: p.get('code') ?? '', token: p.get('token') ?? '' };
}

export function InvitationInbox() {
    const ready = useAuthReady();
    const authed = useIsAuthenticated();
    const user = useUser();

    const list = useListMyInvitations();
    const accept = useAcceptInvitation();
    const decline = useDeclineInvitation();
    const switchOrg = useSwitchOrg();

    const [urlParams] = useState(inviteParamsFromUrl);
    const [items, setItems] = useState<InvitationRecord[]>([]);
    const [outcomes, setOutcomes] = useState<Record<string, RowOutcome>>({});
    const [listError, setListError] = useState<string | null>(null);
    // The SDK's own <InvitationsList> switches the active org on accept
    // by default. Exposed as a choice here because the two halves are
    // genuinely separate calls, and a UI that hides that leaves the
    // reader unable to explain why their token still names the old org.
    const [autoSwitch, setAutoSwitch] = useState(true);
    // Which row is mid-call — the hooks are shared across rows, so
    // `accept.loading` alone cannot say WHICH invitation is in flight.
    const [busyId, setBusyId] = useState<string | null>(null);

    const load = async () => {
        setListError(null);
        try {
            setItems(await list.run() ?? []);
        } catch (err) {
            setListError(err instanceof Error ? err.message : String(err));
        }
    };

    useEffect(() => {
        // Only call the endpoint once there is a session to call it
        // with. Firing it anonymously would produce a 401 the reader
        // then has to interpret, when the honest render is "sign in".
        if (ready && authed) void load();
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [ready, authed]);

    const onAccept = async (inv: InvitationRecord) => {
        setBusyId(inv.id);
        try {
            const org = await accept.run(inv.id);
            let switched: RowOutcome['switched'] = 'skipped';
            if (autoSwitch && org?.id) {
                try {
                    await switchOrg.run(org.id);
                    switched = 'ok';
                } catch {
                    // A failed switch does NOT undo the membership — the
                    // accept already committed server-side. Report both
                    // facts rather than collapsing them into one error.
                    switched = 'failed';
                }
            }
            setOutcomes((prev) => ({ ...prev, [inv.id]: { kind: 'accepted', org, switched } }));
            await load();
        } catch (err) {
            setOutcomes((prev) => ({
                ...prev,
                [inv.id]: { kind: 'error', message: err instanceof Error ? err.message : String(err) },
            }));
        } finally {
            setBusyId(null);
        }
    };

    const onDecline = async (inv: InvitationRecord) => {
        setBusyId(inv.id);
        try {
            await decline.run(inv.id);
            setOutcomes((prev) => ({ ...prev, [inv.id]: { kind: 'declined' } }));
            await load();
        } catch (err) {
            setOutcomes((prev) => ({
                ...prev,
                [inv.id]: { kind: 'error', message: err instanceof Error ? err.message : String(err) },
            }));
        } finally {
            setBusyId(null);
        }
    };

    const matchedByCode = urlParams.code
        ? items.find((i) => i.code === urlParams.code)
        : undefined;

    return (
        <div class="demo-form-wide">
            <LinkExplainer params={urlParams} matched={matchedByCode} hasItems={items.length > 0} />

            <section class="demo-card">
                <div class="demo-step-head">
                    <h2 style={{ margin: 0 }}>Invitations addressed to you</h2>
                    <span class="demo-state" data-state={list.loading ? 'loading' : list.error ? 'error' : list.isIdle ? 'idle' : 'success'}>
                        {list.loading ? 'loading' : list.error ? 'error' : list.isIdle ? 'idle' : 'success'}
                    </span>
                </div>
                <p class="demo-step-endpoint">GET {demoConfig.apiBaseUrl}/me/invitations</p>

                {!ready && <p>Loading session…</p>}

                {ready && !authed && (
                    <div class="demo-callout demo-callout-warn">
                        <p class="demo-callout-title">Sign in to see this list</p>
                        <p>
                            <code>/me/invitations</code> resolves "me" from the access token, so there is
                            nothing to show and nothing to fetch while anonymous. The demo does not call
                            the endpoint in this state — a 401 rendered as an error message would suggest
                            something failed, when the honest answer is that no question was asked.
                        </p>
                        <p><a href="/login">Sign in</a>, then come back.</p>
                    </div>
                )}

                {ready && authed && (
                    <>
                        <p class="demo-hint" style={{ marginTop: 0 }}>
                            Matched on <strong>your own email</strong>
                            {user?.email ? <> — <code>{user.email}</code></> : null}. The server reads the
                            address off your session and returns the invitations addressed to it; the
                            client cannot ask for anyone else's.
                        </p>

                        <div class="demo-add-row">
                            <button
                                type="button"
                                class="vauth-btn vauth-btn-secondary vauth-btn-sm"
                                disabled={list.loading}
                                onClick={() => void load()}
                            >
                                {list.loading ? 'Loading…' : 'Refresh'}
                            </button>
                            <label class="demo-toggle">
                                <input
                                    type="checkbox"
                                    checked={autoSwitch}
                                    onChange={(e) => setAutoSwitch((e.target as HTMLInputElement).checked)}
                                />
                                <span>After accepting, also call <code>switchOrg(org.id)</code></span>
                            </label>
                        </div>

                        {listError && (
                            <div class="demo-callout demo-callout-err">
                                <p class="demo-callout-title">Could not load</p>
                                <p><code>{listError}</code></p>
                            </div>
                        )}

                        {!listError && !list.loading && items.length === 0 && (
                            <div class="demo-callout demo-callout-info">
                                <p class="demo-callout-title">No pending invitations</p>
                                <p>
                                    An empty list is a real answer, not a failure: nobody has invited
                                    {user?.email ? <> <code>{user.email}</code></> : ' this address'} to an
                                    organization, or every invitation to it has already been accepted,
                                    declined, revoked or expired. To produce one, an org admin invites
                                    that exact address from
                                    {' '}<a href="/forms/invite-member-form">Invite Member Form</a>.
                                </p>
                            </div>
                        )}

                        {items.map((inv) => (
                            <InvitationRow
                                key={inv.id}
                                invitation={inv}
                                outcome={outcomes[inv.id]}
                                busy={busyId === inv.id}
                                matched={Boolean(urlParams.code) && inv.code === urlParams.code}
                                onAccept={() => void onAccept(inv)}
                                onDecline={() => void onDecline(inv)}
                            />
                        ))}
                    </>
                )}
            </section>
        </div>
    );
}

/* ─────────────────── The code/token explainer ───────────────────── */

function LinkExplainer(props: {
    params: { code: string; token: string };
    matched: InvitationRecord | undefined;
    hasItems: boolean;
}) {
    const { code, token } = props.params;
    return (
        <>
            <div class="demo-callout demo-callout-warn">
                <p class="demo-callout-title">
                    The emailed link carries <code>code</code> + <code>token</code> — and no invitee
                    endpoint consumes either one
                </p>
                <p>
                    The invitation email links to
                    {' '}<code>{'{yourApp}'}/auth/accept-invite?code=…&amp;token=…</code>. That looks like
                    a redemption link, and for an already-registered user it is not one. The entire
                    invitee-side API is three authenticated calls, all keyed on the invitation's
                    {' '}<strong>id</strong>:
                </p>
                <ul>
                    <li><code>GET /me/invitations</code> — the list below</li>
                    <li><code>POST /me/invitations/{'{id}'}/accept</code></li>
                    <li><code>POST /me/invitations/{'{id}'}/decline</code></li>
                </ul>
                <p>
                    <strong>The id is not a secret and does not need to be.</strong> Accepting is an
                    authenticated act: the server loads the invitation by id and checks that its email
                    equals the caller's own, so knowing an id buys nothing — you can only accept
                    invitations addressed to you. That check is why the flow does not need a bearer
                    token in the URL at all.
                </p>
                <p>
                    <strong>Where <code>code</code> and <code>token</code> DO get consumed:
                    registration.</strong> <code>POST /auth/register</code> accepts
                    {' '}<code>invite_code</code> / <code>invite_token</code> (the SDK surfaces them as
                    the <a href="/forms/register-form">RegisterForm</a>'s <code>inviteCode</code> /
                    {' '}<code>inviteToken</code> props), so a person who has no account yet joins the
                    org as part of signing up. The emailed link is written for THAT reader — the one who
                    cannot sign in yet.
                </p>
                <p>
                    <strong>So your <code>/auth/accept-invite</code> route branches on session, not on
                    the parameters.</strong> No session → send them to register, passing the code/token
                    through so signup joins the org. Session → ignore both values and render this list.
                    The only honest use of <code>code</code> for a signed-in visitor is matching the row
                    they clicked, which is what the highlight below does.
                </p>
            </div>

            {(code || token) && (
                <div class="demo-callout demo-callout-info">
                    <p class="demo-callout-title">This page was opened with invite parameters</p>
                    <dl class="demo-kv">
                        <dt>code</dt><dd><code>{code || '(absent)'}</code></dd>
                        <dt>token</dt><dd><code>{token || '(absent)'}</code></dd>
                    </dl>
                    <p style={{ marginTop: 'var(--space-3)' }}>
                        {props.matched
                            ? <>Matched to the highlighted invitation below by its <code>code</code> field. Nothing was redeemed — the match is local, and accepting still goes through the id.</>
                            : props.hasItems
                                ? <>No invitation in your list carries that <code>code</code>. It may belong to a different address, or it may already have been used.</>
                                : <>Nothing to match against yet — the list is empty or has not loaded.</>}
                    </p>
                </div>
            )}
        </>
    );
}

/* ────────────────────────── One invitation ──────────────────────── */

function InvitationRow(props: {
    invitation: InvitationRecord;
    outcome: RowOutcome | undefined;
    busy: boolean;
    matched: boolean;
    onAccept: () => void;
    onDecline: () => void;
}) {
    const inv = props.invitation;
    const orgName = inv.organization?.name ?? `Organization ${inv.organization_id}`;
    const inviter = inv.invited_by_user?.display_name ?? inv.invited_by_user?.email ?? inv.invited_by;
    const pending = inv.status === 'pending';

    return (
        <div class="demo-invite-row" data-matched={props.matched ? 'true' : 'false'}>
            <div class="demo-invite-head">
                <span class="demo-invite-org">{orgName}</span>
                <span class="demo-badge-status" data-status={inv.status}>{inv.status}</span>
            </div>
            <dl class="demo-kv">
                <dt>invitation id</dt><dd><code>{inv.id}</code></dd>
                <dt>addressed to</dt><dd><code>{inv.email}</code></dd>
                <dt>invited by</dt><dd>{inviter}</dd>
                <dt>code</dt><dd><code>{inv.code}</code></dd>
                {/* `expires_at` is an RFC 3339 string on the wire even where the
                    published typings say `number` — formatTimestamp takes either
                    and never renders "Invalid Date". */}
                <dt>expires</dt><dd>{formatTimestamp(inv.expires_at)}</dd>
            </dl>

            {pending && (
                <div class="demo-invite-actions">
                    <button
                        type="button"
                        class="vauth-btn vauth-btn-primary vauth-btn-sm"
                        disabled={props.busy}
                        onClick={props.onAccept}
                    >
                        {props.busy ? 'Working…' : 'Accept'}
                    </button>
                    <button
                        type="button"
                        class="vauth-btn vauth-btn-secondary vauth-btn-sm"
                        disabled={props.busy}
                        onClick={props.onDecline}
                    >
                        Decline
                    </button>
                    <span class="demo-text-secondary" style={{ fontSize: 'var(--font-size-sm)' }}>
                        both calls take the id above — nothing else
                    </span>
                </div>
            )}

            {props.outcome?.kind === 'accepted' && (
                <div class="demo-callout demo-callout-ok">
                    <p class="demo-callout-title">Accepted — you are a member</p>
                    <p>
                        <code>acceptInvitation(id)</code> resolved to the organization record:
                        {' '}<code>{props.outcome.org?.name ?? 'null'}</code>
                        {props.outcome.org?.id ? <> (<code>{props.outcome.org.id}</code>)</> : null}.
                    </p>
                    <p>
                        {props.outcome.switched === 'ok' && <><strong>Active org switched.</strong> The follow-up <code>switchOrg(org.id)</code> re-issued the access token scoped to the new org.</>}
                        {props.outcome.switched === 'skipped' && <><strong>Your token still names the previous org.</strong> Membership and token scope are two different things: accepting created the membership, and only <code>switchOrg(org.id)</code> re-scopes the token. Tick the box above to run it.</>}
                        {props.outcome.switched === 'failed' && <><strong>Membership committed; the switch did not.</strong> Accepting already succeeded server-side, so this is not a rollback — retry the switch from the <a href="/forms/org-switcher">org switcher</a>.</>}
                    </p>
                </div>
            )}

            {props.outcome?.kind === 'declined' && (
                <div class="demo-callout demo-callout-info">
                    <p class="demo-callout-title">Declined</p>
                    <p>
                        The invitation is spent, not deleted — it moves to <code>declined</code> and
                        stops appearing in the pending list. Declining is not reversible from this side:
                        the org admin has to send a new one.
                    </p>
                </div>
            )}

            {props.outcome?.kind === 'error' && (
                <div class="demo-callout demo-callout-err">
                    <p class="demo-callout-title">The server refused</p>
                    <p><code>{props.outcome.message}</code></p>
                    <p>
                        Expected causes: the invitation was already used or declined (both calls are
                        one-shot), it expired, an admin revoked it, or it is addressed to a different
                        email than the one on your session — the server compares the two and refuses a
                        mismatch, which is the check that makes an unguessable id unnecessary.
                    </p>
                </div>
            )}
        </div>
    );
}
