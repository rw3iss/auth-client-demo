import { InvitationInbox } from '../../components/InvitationInbox.js';
import { createDemoPage } from '../../infra/createDemoPage.js';

const code = `import {
  useListMyInvitations, useAcceptInvitation, useDeclineInvitation, useSwitchOrg,
} from '@rw3iss/auth-client/preact';

// The ENTIRE invitee-side surface. All three are authenticated and keyed
// on the invitation's id — nothing consumes the code/token from the
// emailed link. The server checks the invitation's email against yours,
// which is why the id does not have to be a secret.
const list = useListMyInvitations();
const invitations = await list.run();               // GET /me/invitations

const accept = useAcceptInvitation();
const org = await accept.run(invitation.id);        // POST /me/invitations/{id}/accept

// Membership and token scope are separate: accepting joins the org,
// switchOrg re-issues the access token scoped to it.
const switchOrg = useSwitchOrg();
if (org) await switchOrg.run(org.id);

const decline = useDeclineInvitation();
await decline.run(invitation.id);                   // POST /me/invitations/{id}/decline

// The emailed code/token belong to REGISTRATION — a person with no
// account yet joins the org at signup:
//   <RegisterForm inviteCode={code} inviteToken={token} />`;

export default createDemoPage({
    tier: 'flows',
    id: 'invitation-inbox',
    code,
    stageLayout: 'flow',
    render: () => <InvitationInbox />,
});
