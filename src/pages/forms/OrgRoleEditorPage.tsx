import { OrgRoleEditor } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { OrgRoleEditor } from '@vendidit/auth-client/preact/ui/forms';

export function RolesPage() {
  return <OrgRoleEditor />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'org-role-editor',
    code,
    render: () => <OrgRoleEditor />,
});
