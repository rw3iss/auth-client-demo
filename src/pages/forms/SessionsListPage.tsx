import { SessionsList } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { SessionsList } from '@vendidit/auth-client/preact/ui/forms';

export function ActiveSessions() {
  return <SessionsList />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'sessions-list',
    code,
    render: () => <SessionsList />,
});
