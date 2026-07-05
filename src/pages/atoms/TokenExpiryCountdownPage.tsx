import { TokenExpiryCountdown } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { TokenExpiryCountdown } from '@vendidit/auth-client/preact/ui/atoms';

export function DebugBar() {
  return (
    <span>
      Token expires in <TokenExpiryCountdown />
    </span>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'token-expiry-countdown',
    code,
    stageLayout: 'center',
    render: () => (
        <>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>Expires in</span>
            <TokenExpiryCountdown />
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Renders nothing when anonymous — sign in to see the live countdown.
        </p>
        </>
    ),
});
