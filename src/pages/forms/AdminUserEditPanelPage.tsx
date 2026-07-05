import { AdminUserEditPanel } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { AdminUserEditPanel, RoleGate } from '@vendidit/auth-client/preact/ui';

export function AdminUserEditPage({ user, currentRoles }) {
  return (
    <RoleGate anyOf={['system_admin', 'super_admin']}>
      <AdminUserEditPanel
        user={user}
        currentRoles={currentRoles}
        currentUserIsSystemAdmin={true}  // gates the "Delete user" affordance
        onSaved={() => toast('Saved')}
        onDeleted={() => router.push('/admin/users')}
      />
    </RoleGate>
  );
}`;

// Stub user for the demo since this page renders standalone (the real
// integration is at /admin/users/:id below).
const mockUser = {
    id: 'demo-user-id',
    email: 'jane.doe@vendidit.com',
    first_name: 'Jane',
    last_name: 'Doe',
    display_name: 'Jane Doe',
    status: 'active',
    email_verified: true,
    auth_provider: 'local',
};

export default createDemoPage({
    tier: 'forms',
    id: 'admin-user-edit-panel',
    code,
    render: () => (
        <>
        <AdminUserEditPanel
            user={mockUser}
            currentRoles={['base_user', 'org_member']}
        />
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Stub user — save/delete actions will 404 against a real backend.
        </p>
        </>
    ),
});
