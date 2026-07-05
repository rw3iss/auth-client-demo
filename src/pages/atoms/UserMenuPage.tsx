import { UserMenu } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { UserMenu } from '@vendidit/auth-client/preact/ui/atoms';

export function HeaderRight() {
  // Only renders when authenticated; pair with a "Sign in" link otherwise.
  return <UserMenu />;
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'user-menu',
    code,
    stageLayout: 'center',
    render: () => (
        <>
        <UserMenu />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Sign in to see the menu trigger.
        </p>
        </>
    ),
});
