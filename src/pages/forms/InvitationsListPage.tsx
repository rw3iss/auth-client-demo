import { InvitationsList } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { InvitationsList } from '@vendidit/auth-client/preact/ui/forms';

export function InboxInvitations() {
  return <InvitationsList />;  // accept auto-switches org
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'invitations-list',
    code,
    render: () => <InvitationsList />,
});
