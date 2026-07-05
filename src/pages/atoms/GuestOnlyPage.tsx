import { GuestOnly } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { GuestOnly } from '@vendidit/auth-client/preact/ui/atoms';

export function LoginPage() {
  return (
    <GuestOnly fallback={<a href="/dashboard">You're already signed in →</a>}>
      <LoginForm />
    </GuestOnly>
  );
}`;

export default createDemoPage({
    tier: 'atoms',
    id: 'guest-only',
    code,
    render: () => (
        <GuestOnly fallback={<em style={{ color: 'var(--color-text-muted)' }}>(authenticated — fallback shown)</em>}>
            <strong>You're signed out — this content is visible.</strong>
        </GuestOnly>
    ),
});
