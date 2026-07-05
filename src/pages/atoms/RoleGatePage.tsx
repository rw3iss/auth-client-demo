import { RoleGate } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { RoleGate } from '@vendidit/auth-client/preact/ui/atoms';

export function AdminLink() {
  return (
    <RoleGate anyOf={['system_admin', 'super_admin']}>
      <a href="/admin">Admin →</a>
    </RoleGate>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'role-gate',
    code,
    render: () => (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <div>
                <code>anyOf={`{['system_admin', 'super_admin']}`}</code>:{' '}
                <RoleGate anyOf={['system_admin', 'super_admin']} fallback={<em style={{ color: 'var(--color-text-muted)' }}>hidden</em>}>
                    <strong>visible (you have one of those roles)</strong>
                </RoleGate>
            </div>
            <div>
                <code>allOf={`{['org_admin']}`}</code>:{' '}
                <RoleGate allOf={['org_admin']} fallback={<em style={{ color: 'var(--color-text-muted)' }}>hidden</em>}>
                    <strong>visible (you have org_admin)</strong>
                </RoleGate>
            </div>
        </div>
    ),
});
