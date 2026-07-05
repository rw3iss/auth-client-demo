import { OrgCreateForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { OrgCreateForm } from '@vendidit/auth-client/preact/ui/forms';

export function AdminNewOrgPage() {
  return (
    <OrgCreateForm onCreated={(org) => router.push('/admin/orgs/' + org.id)} />
  );
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'org-create-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-medium">
            <OrgCreateForm />
        </div>
    ),
});
