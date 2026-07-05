import { PasswordResetForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { PasswordResetForm } from '@vendidit/auth-client/preact/ui/forms';

export function ResetRoute() {
  const token = new URLSearchParams(location.search).get('token') ?? '';
  return <PasswordResetForm token={token} loginHref="/login" />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'password-reset-form',
    code,
    stageLayout: 'flow',
    render: () => {
        const token = typeof window !== 'undefined'
        ? (new URLSearchParams(window.location.search).get('token') ?? 'DEMO_TOKEN')
        : 'DEMO_TOKEN';
        return (
        <div class="demo-form-narrow">
            <PasswordResetForm token={token} loginHref="/forms/login-form" />
        </div>
        );
    },
});
