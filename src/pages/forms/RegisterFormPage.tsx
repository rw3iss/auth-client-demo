import { RegisterForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { RegisterForm } from '@vendidit/auth-client/preact/ui/forms';

export function SignUpPage() {
  return (
    <RegisterForm
      onSuccess={() => router.push('/verify-email')}
    />
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'register-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-narrow">
            <RegisterForm />
        </div>
    ),
});
