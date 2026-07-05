import { LoginForm } from '@vendidit/auth-client/preact/ui/forms';
import { SsoButtonGroup } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { LoginForm } from '@vendidit/auth-client/preact/ui/forms';
import { SsoButtonGroup } from '@vendidit/auth-client/preact/ui/atoms';

export function SignInPage() {
  return (
    <LoginForm
      forgotPasswordHref="/auth/forgot"
      onSuccess={() => router.push('/dashboard')}
      belowSubmit={
        <>
          <div class="vauth-divider"><span>or with SSO</span></div>
          <SsoButtonGroup redirectUrl={window.location.origin + '/auth/callback'} />
        </>
      }
    />
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'login-form',
    code,
    stageLayout: 'flow',
    render: () => {
        const redirect = typeof window !== 'undefined' ? `${window.location.origin}/flows/complete-sso-callback-flow` : '/';
        return (
        <div class="demo-form-narrow">
            <LoginForm
                forgotPasswordHref="/forms/password-reset-request-form"
                belowSubmit={
                    <>
                        <div class="vauth-divider"><span>or with SSO</span></div>
                        <SsoButtonGroup redirectUrl={redirect} />
                    </>
                }
            />
        </div>
        );
    },
});
