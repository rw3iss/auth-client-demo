import { useLocation } from 'preact-iso';
import {
    UserProfileCard,
    ChangePasswordForm,
    SessionsList,
    InvitationsList,
    DeleteAccountForm,
} from '@vendidit/auth-client/preact/ui/forms';
import {
    ProtectedRoute,
    LogoutAllButton,
    TokenExpiryCountdown,
} from '@vendidit/auth-client/preact/ui/atoms';
import { useAuth } from '@vendidit/auth-client/preact';
import { roleLabel } from '@vendidit/auth-client';

/**
 * /profile — gated to authenticated users. Composes SDK components
 * end-to-end: identity card up top, then change-password / sessions /
 * pending invitations / sign-out-everywhere. The demo eats its own
 * dogfood: the entire page is just five SDK components stacked.
 */
export function ProfilePage() {
    const location = useLocation();
    const auth = useAuth();
    // Base roles are carried in the access token's `roles` claim, so
    // reading them off the snapshot avoids an extra round-trip. Org-
    // scoped roles arrive via `claims.permissions` indirectly but are
    // not surfaced here yet (see "Future" note in the auth-shared
    // README — application/org role namespaces are planned).
    const baseRoles = auth.claims?.roles ?? [];
    return (
        <ProtectedRoute fallback={<p>Sign in to view your profile. <a href="/login">Sign in →</a></p>}>
            <div class="demo-profile">
                <header class="demo-page-header">
                    <h1>Your profile</h1>
                    <p>Authentication details, account security, and active sessions.</p>
                </header>

                <UserProfileCard />

                <section class="vauth-section">
                    <h2>Roles</h2>
                    {baseRoles.length === 0 ? (
                        <p class="demo-text-secondary">No base roles assigned.</p>
                    ) : (
                        <ul class="demo-role-list">
                            {baseRoles.map((code) => (
                                <li key={code} class="demo-role-chip" title={code}>
                                    {roleLabel(code)}
                                </li>
                            ))}
                        </ul>
                    )}
                </section>

                <section class="vauth-section">
                    <h2>Session</h2>
                    <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
                        Access token expires in <TokenExpiryCountdown />.
                    </p>
                </section>

                <section class="vauth-section">
                    <h2>Change password</h2>
                    <ChangePasswordForm />
                </section>

                <section class="vauth-section">
                    <h2>Pending invitations</h2>
                    <InvitationsList />
                </section>

                <section class="vauth-section">
                    <h2>Active sessions</h2>
                    <SessionsList />
                    <div class="vauth-section-footer">
                        <LogoutAllButton />
                    </div>
                </section>

                <section class="vauth-section vauth-section-danger">
                    <h2>Danger zone</h2>
                    <DeleteAccountForm onDeleted={() => location.route('/')} />
                </section>
            </div>
        </ProtectedRoute>
    );
}
