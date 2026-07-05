import { InvitationsList } from '@rw3iss/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { InvitationsList } from '@rw3iss/auth-client/preact/ui/forms';

export function InboxInvitations() {
  return <InvitationsList />;  // accept auto-switches org
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'invitations-list',
    code,
    render: () => <InvitationsList />,
});
