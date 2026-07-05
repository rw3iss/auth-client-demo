import { AuditLogTable } from '@vendidit/auth-client/preact/ui/forms';
import { ProtectedRoute, RoleGate } from '@vendidit/auth-client/preact/ui/atoms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { AuditLogTable, RoleGate } from '@vendidit/auth-client/preact/ui';

export function AdminAuditPage() {
  return (
    <RoleGate anyOf={['system_admin', 'super_admin']}>
      <AuditLogTable />
    </RoleGate>
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'audit-log-table',
    code,
    render: () => (
        <ProtectedRoute fallback={<p>Sign in to see the audit log.</p>}>
            <RoleGate anyOf={['system_admin', 'super_admin']} fallback={<p>Admin access required.</p>}>
                <AuditLogTable />
            </RoleGate>
        </ProtectedRoute>
    ),
});
