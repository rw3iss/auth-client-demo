import { AuditLogTable } from '@vendidit/auth-client/preact/ui/forms';
import { AdminPage } from '../infra/guards/AdminPage.js';

/**
 * /admin/audit-log — gated admin viewer. Guard chrome lives in
 * <AdminPage>; this file owns the page body only.
 */
export function AdminAuditLogPage() {
    return (
        <AdminPage>
            <div class="demo-admin-audit-log">
                <header class="demo-page-header">
                    <h1>Audit log</h1>
                    <p>Every security-relevant event the server has recorded. Newest first.</p>
                </header>
                <AuditLogTable pageSize={50} />
            </div>
        </AdminPage>
    );
}
