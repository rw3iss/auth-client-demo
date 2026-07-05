import { CompleteAccountSecurityFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteAccountSecurityFlow } from '@vendidit/auth-client/preact/ui/flows';

export function SecurityRoute() {
  return <CompleteAccountSecurityFlow />;
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-account-security-flow',
    code,
    render: () => (
        <>
        <CompleteAccountSecurityFlow />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Renders nothing when anonymous — sign in to see the full security surface.
        </p>
        </>
    ),
});
