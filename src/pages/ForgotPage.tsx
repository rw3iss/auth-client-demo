import { CompletePasswordResetFlow } from '@vendidit/auth-client/preact/ui/flows';
import { AuthShell } from '../infra/AuthShell.js';
import { GuestOnlyPage } from '../infra/guards/GuestOnlyPage.js';

/**
 * /auth/forgot — anonymous password-reset entry. Delegates entirely to
 * <CompletePasswordResetFlow>, which branches on whether the URL
 * carries a reset token: no token = "request a reset link", token
 * present = "set new password". One route, one component.
 */
export function ForgotPage() {
    const token = typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('token') ?? undefined)
        : undefined;
    return (
        <GuestOnlyPage>
            <AuthShell>
                <CompletePasswordResetFlow
                    {...(token && { token })}
                    loginHref="/login"
                />
            </AuthShell>
        </GuestOnlyPage>
    );
}
