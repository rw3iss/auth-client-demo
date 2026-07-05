import {
    SsoButton,
    SignInWithGoogleButton,
    SignInWithAppleButton,
    SignInWithMicrosoftButton,
    SignInWithGitHubButton,
} from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import {
  SignInWithGoogleButton,
  SignInWithAppleButton,
  SignInWithMicrosoftButton,
  SignInWithGitHubButton,
  SsoButton,
} from '@vendidit/auth-client/preact/ui/atoms';

export function Sample() {
  const redirectUrl = window.location.origin + '/auth/callback';
  return (
    <>
      <SignInWithGoogleButton redirectUrl={redirectUrl} />
      <SignInWithAppleButton redirectUrl={redirectUrl} />
      <SignInWithMicrosoftButton redirectUrl={redirectUrl} />
      <SignInWithGitHubButton redirectUrl={redirectUrl} />

      {/* Custom provider (Okta, Auth0, etc.) — provide your own brand label + icon: */}
      <SsoButton provider="custom" brandLabel="Acme SSO" redirectUrl={redirectUrl} />
    </>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'sso-button',
    code,
    render: () => {
        const redirect = typeof window !== 'undefined' ? `${window.location.origin}/flows/complete-sso-callback-flow` : '/';
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)', maxWidth: 320 }}>
                <SignInWithGoogleButton redirectUrl={redirect} />
                <SignInWithAppleButton redirectUrl={redirect} />
                <SignInWithMicrosoftButton redirectUrl={redirect} />
                <SignInWithGitHubButton redirectUrl={redirect} />
                <SsoButton provider="custom" brandLabel="Acme SSO" redirectUrl={redirect} />
            </div>
        );
    },
});
