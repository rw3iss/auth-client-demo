import { InvitationAcceptCard } from '@rw3iss/auth-client/preact/ui/forms';
import type { InvitationRecord } from '@rw3iss/auth-client';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { InvitationAcceptCard } from '@rw3iss/auth-client/preact/ui/forms';

export function AcceptRoute({ invitation }) {
  return (
    <InvitationAcceptCard
      invitation={invitation}
      onAccepted={(org) => router.push('/dashboard?org=' + org.id)}
    />
  );
}`;

const mockInvitation: InvitationRecord = {
    id: 'demo-invitation-id',
    organization_id: 'demo-org-id',
    email: 'you@example.com',
    code: 'DEMO123',
    invited_by: 'demo-admin-id',
    expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
    status: 'pending',
    organization: { id: 'demo-org-id', slug: 'demo-org', name: 'Demo Organization' },
    invited_by_user: { id: 'demo-admin-id', email: 'admin@example.com' },
};

export default createDemoPage({
    tier: 'forms',
    id: 'invitation-accept-card',
    code,
    stageLayout: 'flow',
    render: () => (
        <>
        <InvitationAcceptCard invitation={mockInvitation} />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            The invitation above is a stub for demo purposes — accepting it will 404 against a real backend.
        </p>
        </>
    ),
});
