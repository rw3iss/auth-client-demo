import { DeleteAccountForm } from '@rw3iss/auth-client/preact/ui/forms';
import { ProtectedRoute } from '@rw3iss/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { DeleteAccountForm, ProtectedRoute } from '@rw3iss/auth-client/preact/ui';

export function DangerZone() {
  return (
    <ProtectedRoute fallback={<a href="/login">Sign in</a>}>
      <DeleteAccountForm onDeleted={() => router.push('/')} />
    </ProtectedRoute>
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'delete-account-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-medium">
            <ProtectedRoute fallback={<p>Sign in to see the danger zone.</p>}>
                <DeleteAccountForm />
            </ProtectedRoute>
        </div>
    ),
});
