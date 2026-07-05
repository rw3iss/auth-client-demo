import { InvitationsAdminList } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { InvitationsAdminList, InviteMemberForm } from '@vendidit/auth-client/preact/ui/forms';
import { useState } from 'preact/hooks';

export function InvitesPanel() {
  const [tick, setTick] = useState(0);
  return (
    <>
      <InviteMemberForm onCreated={() => setTick((t) => t + 1)} />
      <InvitationsAdminList refreshKey={tick} />
    </>
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'invitations-admin-list',
    code,
    render: () => <InvitationsAdminList />,
});
