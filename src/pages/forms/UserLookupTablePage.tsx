import { UserLookupTable } from '@vendidit/auth-client/preact/ui/forms';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import { UserLookupTable } from '@vendidit/auth-client/preact/ui/forms';

export function AdminLookup() {
  return <UserLookupTable />;
}`;

export default createDemoPage({
    tier: 'forms',
    id: 'user-lookup-table',
    code,
    render: () => <UserLookupTable />,
});
