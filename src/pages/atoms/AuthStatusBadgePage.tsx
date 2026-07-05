import { AuthStatusBadge } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { AuthStatusBadge } from '@vendidit/auth-client/preact/ui/atoms';

export function HeaderBadge() {
  return <AuthStatusBadge />;
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'auth-status-badge',
    code,
    stageLayout: 'center',
    render: () => <AuthStatusBadge />,
});
