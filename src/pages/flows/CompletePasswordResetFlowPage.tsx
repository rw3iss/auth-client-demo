import { CompletePasswordResetFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompletePasswordResetFlow } from '@vendidit/auth-client/preact/ui/flows';

export function ResetRoute() {
  const token = new URLSearchParams(location.search).get('token') ?? undefined;
  return <CompletePasswordResetFlow token={token} loginHref="/auth/login" />;
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-password-reset-flow',
    code,
    stageLayout: 'flow',
    render: () => {
        const token = typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('token') ?? undefined)
        : undefined;
        return (
        <CompletePasswordResetFlow
            {...(token !== undefined && { token })}
            loginHref="/flows/complete-login-flow"
        />
        );
    },
});
