import { LogoutAllButton } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { LogoutAllButton } from '@vendidit/auth-client/preact/ui/atoms';

export function SecuritySection() {
  return <LogoutAllButton />;
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'logout-all-button',
    code,
    render: () => (
        <>
        <LogoutAllButton />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Confirm-dialog wired by default; pass <code>confirm={`{false}`}</code> to skip.
        </p>
        </>
    ),
});
