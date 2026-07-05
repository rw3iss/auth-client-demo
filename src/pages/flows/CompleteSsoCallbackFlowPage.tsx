import { CompleteSsoCallbackFlow } from '@vendidit/auth-client/preact/ui/flows';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { CompleteSsoCallbackFlow } from '@vendidit/auth-client/preact/ui/flows';

export function AuthCallbackRoute() {
  return (
    <CompleteSsoCallbackFlow
      onSuccess={() => router.push('/dashboard')}
      onError={(err) => console.error('SSO failed', err)}
    />
  );
}`;

export default createDemoPage({
    tier: 'flows',
    id: 'complete-sso-callback-flow',
    code,
    render: () => (
        <>
        <CompleteSsoCallbackFlow />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Navigate here with <code>?code=…&state=…</code> in the URL to trigger the exchange.
        </p>
        </>
    ),
});
