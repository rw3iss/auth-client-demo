import { PermissionGate } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { PermissionGate } from '@vendidit/auth-client/preact/ui/atoms';

export function InviteButton() {
  return (
    <PermissionGate anyOf={['org:members:invite']}>
      <button>Invite member</button>
    </PermissionGate>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'permission-gate',
    code,
    render: () => (
        <div>
            <code>anyOf={`{['org:members:invite']}`}</code>:{' '}
            <PermissionGate anyOf={['org:members:invite']} fallback={<em style={{ color: 'var(--color-text-muted)' }}>hidden</em>}>
                <strong>visible</strong>
            </PermissionGate>
        </div>
    ),
});
