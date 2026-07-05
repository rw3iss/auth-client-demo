import { CompleteImpersonationFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteImpersonationFlow } from '@vendidit/auth-client/preact/ui/flows';

export function AdminImpersonatePage() {
  return <CompleteImpersonationFlow />;
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-impersonation-flow',
    code,
    render: () => <CompleteImpersonationFlow />,
});
