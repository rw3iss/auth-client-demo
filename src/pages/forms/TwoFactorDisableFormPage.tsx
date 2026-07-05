import { TwoFactorDisableForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { TwoFactorDisableForm } from '@vendidit/auth-client/preact/ui/forms';

export function Disable2FA() {
  return <TwoFactorDisableForm />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'two-factor-disable-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-narrow">
            <TwoFactorDisableForm />
        </div>
    ),
});
