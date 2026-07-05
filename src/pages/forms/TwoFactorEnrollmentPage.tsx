import { TwoFactorEnrollment } from '@rw3iss/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { TwoFactorEnrollment } from '@rw3iss/auth-client/preact/ui/forms';

export function Setup2FAPage() {
  return <TwoFactorEnrollment onComplete={showSuccessToast} />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'two-factor-enrollment',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-wide">
            <TwoFactorEnrollment />
        </div>
    ),
});
