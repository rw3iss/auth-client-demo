import { MagicLinkRequestForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { MagicLinkRequestForm } from '@vendidit/auth-client/preact/ui/forms';

export function PasswordlessLogin() {
  return <MagicLinkRequestForm />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'magic-link-request-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-narrow">
            <MagicLinkRequestForm />
        </div>
    ),
});
