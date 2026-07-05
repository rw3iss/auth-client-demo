import { MembersList } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { MembersList } from '@vendidit/auth-client/preact/ui/forms';

export function OrgSettingsMembers() {
  return <MembersList />;  // uses active org from useOrg()
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'members-list',
    code,
    render: () => <MembersList />,
});
