import { useLocation } from 'preact-iso';
import { RegisterForm } from '@vendidit/auth-client/preact/ui/forms';
import { useAppPolicy } from '@vendidit/auth-client/preact';
import { demoConfig } from '../auth-client-config.js';
import { AuthShell } from '../infra/AuthShell.js';
import { GuestOnlyPage } from '../infra/guards/GuestOnlyPage.js';

/**
 * /register — anonymous-only sign-up page. Threads the app's
 * registration policy through <RegisterForm> so the form pre-validates
 * the email domain client-side AND tags the request with `app_code`
 * so the server applies the same policy server-side + auto-adds the
 * user to the app's default organization (Vendidit, in our case).
 */
export function RegisterPage() {
    const location = useLocation();
    const { policy } = useAppPolicy(demoConfig.appCode);

    return (
        <GuestOnlyPage>
            <AuthShell>
                <header class="demo-auth-header">
                    <h1>Create an account</h1>
                    <p>
                        Vendidit-internal demo —
                        {policy?.allowed_email_domains?.length
                            ? ` only ${policy.allowed_email_domains.map((d: string) => '@' + d).join(', ')} addresses can register.`
                            : ' any email is accepted.'}
                        {policy?.has_default_organization && policy.default_organization_name && (
                            <> You'll be added to <strong>{policy.default_organization_name}</strong> automatically.</>
                        )}
                    </p>
                </header>
                <RegisterForm
                    appCode={demoConfig.appCode}
                    {...(policy?.allowed_email_domains && policy.allowed_email_domains.length > 0
                        && { allowedEmailDomains: policy.allowed_email_domains })}
                    onSuccess={() => location.route('/')}
                    belowSubmit={
                        <p class="demo-auth-footer">
                            Already have an account? <a href="/login">Sign in →</a>
                        </p>
                    }
                />
            </AuthShell>
        </GuestOnlyPage>
    );
}
