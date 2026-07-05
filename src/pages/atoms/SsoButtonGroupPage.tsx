import { SsoButtonGroup } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { SsoButtonGroup } from '@vendidit/auth-client/preact/ui/atoms';

export function SignInPanel() {
  return (
    <SsoButtonGroup
      redirectUrl={window.location.origin + '/auth/callback'}
      providers={['google', 'apple', 'microsoft', 'github']}
    />
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'sso-button-group',
    code,
    render: () => {
        const redirect = typeof window !== 'undefined' ? `${window.location.origin}/flows/complete-sso-callback-flow` : '/';
        return (
        <div style={{ maxWidth: 320 }}>
            <SsoButtonGroup redirectUrl={redirect} />
        </div>
        );
    },
});
