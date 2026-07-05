import { EmailVerificationNotice } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { EmailVerificationNotice } from '@vendidit/auth-client/preact/ui/forms';

export function AfterSignup() {
  return <EmailVerificationNotice email="new@example.com" />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'email-verification-notice',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-wide">
            <EmailVerificationNotice email="demo@example.com" />
        </div>
    ),
});
