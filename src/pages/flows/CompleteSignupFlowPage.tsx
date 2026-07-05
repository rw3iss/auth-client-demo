import { CompleteSignupFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteSignupFlow } from '@vendidit/auth-client/preact/ui/flows';

export function SignupRoute() {
  return <CompleteSignupFlow loginHref="/auth/login" />;
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-signup-flow',
    code,
    stageLayout: 'flow',
    render: () => <CompleteSignupFlow loginHref="/flows/complete-login-flow" />,
});
