import { AuthLoading } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { AuthLoading } from '@vendidit/auth-client/preact/ui/atoms';

export function AppRoot() {
  return (
    <AuthLoading fallback={<SplashScreen />}>
      <AppShell>
        <Router />
      </AppShell>
    </AuthLoading>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'auth-loading',
    code,
    stageLayout: 'center',
    render: () => (
        <AuthLoading>
            <span style={{ color: 'var(--color-success)' }}>✓ Auth ready — children visible.</span>
        </AuthLoading>
    ),
});
