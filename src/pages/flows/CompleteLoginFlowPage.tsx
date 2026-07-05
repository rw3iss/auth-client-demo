import { CompleteLoginFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteLoginFlow } from '@vendidit/auth-client/preact/ui/flows';

export function LoginRoute() {
  return (
    <CompleteLoginFlow
      forgotPasswordHref="/auth/forgot"
      registerHref="/auth/signup"
      onSuccess={() => router.push('/dashboard')}
    />
  );
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-login-flow',
    code,
    stageLayout: 'flow',
    render: () => (
        <CompleteLoginFlow
            forgotPasswordHref="/flows/complete-password-reset-flow"
            registerHref="/flows/complete-signup-flow"
        />
    ),
});
