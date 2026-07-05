import { OrgSwitcher } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { OrgSwitcher } from '@vendidit/auth-client/preact/ui/forms';

export function HeaderOrgSelector() {
  return <OrgSwitcher onSwitch={(org) => console.log('switched to', org.name)} />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'org-switcher',
    code,
    render: () => (
        <>
        <div style={{ maxWidth: 320 }}>
            <OrgSwitcher />
        </div>
        <p style={{ color: 'var(--color-text-muted)', fontSize: 13 }}>
            Renders nothing when anonymous or when the user has zero org memberships.
        </p>
        </>
    ),
});
