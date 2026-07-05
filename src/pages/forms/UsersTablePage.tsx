import { UsersTable } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { UsersTable } from '@vendidit/auth-client/preact/ui/forms';

export function AdminUsersPage() {
  return (
    <UsersTable
      onRowClick={(u) => router.push('/admin/users/' + u.id)}
    />
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'users-table',
    code,
    render: () => <UsersTable />,
});
