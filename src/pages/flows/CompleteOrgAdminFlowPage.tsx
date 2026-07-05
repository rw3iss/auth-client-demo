import { CompleteOrgAdminFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteOrgAdminFlow } from '@vendidit/auth-client/preact/ui/flows';

export function OrgAdminRoute() {
  return <CompleteOrgAdminFlow />;  // uses active org from useOrg()
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-org-admin-flow',
    code,
    render: () => <CompleteOrgAdminFlow />,
});
