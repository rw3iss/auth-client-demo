import { LogoutButton } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { LogoutButton } from '@vendidit/auth-client/preact/ui/atoms';

export function Sample() {
  return (
    <>
      <LogoutButton />
      <LogoutButton variant="primary" label="Sign out now" />
      <LogoutButton variant="danger" />
    </>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'logout-button',
    code,
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
            <LogoutButton />
            <LogoutButton variant="primary" label="Sign out now" />
            <LogoutButton variant="danger" />
        </div>
    ),
});
