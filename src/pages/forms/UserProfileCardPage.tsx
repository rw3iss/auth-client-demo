import { UserProfileCard } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { UserProfileCard } from '@vendidit/auth-client/preact/ui/forms';

export function ProfileWidget() {
  return <UserProfileCard showRoles />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'user-profile-card',
    code,
    render: () => (
        <>
        <UserProfileCard />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Renders nothing when anonymous. Sign in to populate.
        </p>
        </>
    ),
});
