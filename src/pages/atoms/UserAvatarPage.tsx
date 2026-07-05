import { UserAvatar } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { UserAvatar } from '@vendidit/auth-client/preact/ui/atoms';

export function HeaderAvatar() {
  return <UserAvatar size={36} />;
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'user-avatar',
    code,
    stageLayout: 'center',
    render: () => (
        <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center' }}>
            <UserAvatar size={28} />
            <UserAvatar size={36} />
            <UserAvatar size={48} />
            <UserAvatar size={64} />
        </div>
    ),
});
