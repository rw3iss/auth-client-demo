import { ChangePasswordForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { ChangePasswordForm } from '@vendidit/auth-client/preact/ui/forms';

export function SecurityPage() {
  return <ChangePasswordForm onSuccess={showToast} />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'change-password-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-narrow">
            <ChangePasswordForm />
        </div>
    ),
});
