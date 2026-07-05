import { PasswordResetRequestForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { PasswordResetRequestForm } from '@vendidit/auth-client/preact/ui/forms';

export function ForgotPage() {
  return <PasswordResetRequestForm />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'password-reset-request-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-narrow">
            <PasswordResetRequestForm />
        </div>
    ),
});
