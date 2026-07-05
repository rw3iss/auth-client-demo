import { ProtectedRoute } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { ProtectedRoute } from '@vendidit/auth-client/preact/ui/atoms';

export function DashboardRoute() {
  return (
    <ProtectedRoute fallback={<a href="/login">Please sign in →</a>}>
      <Dashboard />
    </ProtectedRoute>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'protected-route',
    code,
    render: () => (
        <ProtectedRoute fallback={<em style={{ color: 'var(--color-text-muted)' }}>(anonymous — fallback shown)</em>}>
            <strong>You're signed in — this content is visible.</strong>
        </ProtectedRoute>
    ),
});
