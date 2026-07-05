import { InviteMemberForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { InviteMemberForm } from '@vendidit/auth-client/preact/ui/forms';

export function InvitePanel() {
  return (
    <InviteMemberForm onCreated={(inv) => toast(\`Invited \${inv.email}\`)} />
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'invite-member-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-medium">
            <InviteMemberForm />
        </div>
    ),
});
