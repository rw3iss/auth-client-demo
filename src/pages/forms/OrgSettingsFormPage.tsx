import { OrgSettingsForm } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { OrgSettingsForm } from '@vendidit/auth-client/preact/ui/forms';

export function SettingsPage() {
  return <OrgSettingsForm onSaved={() => toast('Saved')} />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'org-settings-form',
    code,
    stageLayout: 'flow',
    render: () => (
        <div class="demo-form-medium">
            <OrgSettingsForm />
        </div>
    ),
});
