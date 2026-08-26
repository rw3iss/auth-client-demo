import { PasswordResetRoundTrip } from '../../components/PasswordResetRoundTrip.js';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { useRequestPasswordReset, useResetPassword } from '@rw3iss/auth-client/preact';

// 1 — anonymous. Resolves to void: the response is identical whether or
//     not the address is registered (anti-enumeration). Say "if that
//     address has an account, we've sent a link" — never "check your email".
const request = useRequestPasswordReset();
await request.run({ email, appCode });          // client.account.requestPasswordReset(email, appCode?)

// 2 — anonymous, on the route the emailed link points at.
//     Single-use token; returns no token pair, so send them to sign in.
const token = new URLSearchParams(location.search).get('token') ?? '';
const reset = useResetPassword();
await reset.run({ token, newPassword });        // client.account.resetPassword(token, newPassword)`;

export default createDemoPage({
    tier: 'flows',
    id: 'password-reset-round-trip',
    code,
    stageLayout: 'flow',
    render: () => <PasswordResetRoundTrip />,
});
