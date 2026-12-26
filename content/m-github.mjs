import { p, h, list, keys, terms, table, dg, quiz, flips, tip, analogy, warn, talk, ask, verified, sources, GH, GHES, MS } from "./blocks.mjs";

const EMU = `${GH}/admin/concepts/identity-and-access-management/enterprise-managed-users`;
const EMU_RESTRICT = `${GH}/admin/managing-iam/understanding-iam-for-enterprises/abilities-and-restrictions-of-managed-user-accounts`;
const FUND = `${GH}/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals`;
const USERNAMES = `${GH}/admin/managing-iam/iam-configuration-reference/username-considerations-for-external-authentication`;

export const githubMods = [
  // ----------------------------------------------------------------- GITHUB
  {
    id: "github",
    title: "GitHub identity models",
    icon: "mark-github",
    time: 46,
    summary: "Personal accounts versus Enterprise Managed Users versus GitHub Enterprise Server, Copilot licensing, tokens and outside collaborators.",
    outcomes: [
      "Choose between GHEC with personal accounts, EMU and GHES using clear questions",
      "Walk an EMU sign-in and provisioning flow end to end",
      "State what EMU supports and what it does not",
      "Separate Copilot seat assignment from authentication",
      "Pick the right credential type: Actions OIDC, GitHub App, OAuth app, PAT or SSH key",
      "Design access for contractors and outside collaborators",
    ],
    lessons: [
      {
        id: "models",
        title: "Three ways to connect identity to GitHub",
        blocks: [
          p("GitHub offers more than one **account model**, and the identity answer depends on which one the customer runs or should run. Find the model before discussing protocols."),
          table(
            ["", "GHEC with personal accounts", "Enterprise Managed Users (EMU)", "GitHub Enterprise Server (GHES)"],
            [
              ["Where it runs", "GitHub-hosted (github.com), enterprise and organizations", "GitHub-hosted: github.com or GHE.com (data residency)", "Self-hosted by the customer"],
              ["Who owns the account", "The **individual**. The enterprise or organization grants access to it.", "The **enterprise**. The IdP creates and controls the account.", "The instance. Accounts exist on the customer's server."],
              ["Sign-in", "Personal credentials, plus SAML SSO that the organization or enterprise can require", "Only through the customer's IdP (SAML or OIDC for Entra ID)", "Built-in, LDAP, SAML or CAS"],
              ["Provisioning", "Organization-level SCIM is documented for Entra ID, Okta and OneLogin. No enterprise-level SCIM.", "SCIM from the IdP is central. It creates, updates and suspends the managed accounts.", "Optional SCIM, which requires SAML. Without it, SAML creates accounts just in time. Check the supported IdP list for the version."],
              ["Public open-source contribution", "Yes, with the personal account", "No. Managed users cannot create public content or collaborate outside the enterprise.", "Depends on how the instance is exposed"],
              ["Typical fit", "Developers who have existing GitHub identities, mixed work and open source", "Strict control, regulated environments, full lifecycle from the IdP", "Data must stay on the customer's own infrastructure"],
            ],
            "Verify the supported IdPs and options for the customer's exact product version."
          ),
          dg("gh-model", "Which model fits? A conversation guide", "Answer the questions"),
          warn("GHES and Copilot are not the same thing", "**GitHub Enterprise Server** is a self-hosted GitHub. **GitHub Copilot** is a service with its own licensing. Do not use one word for the other. How Copilot seats reach users of a GHES customer depends on GitHub's cloud and connection options. Read the current Copilot guidance for GHES customers before you promise anything."),
          verified("GHES authentication list", "GitHub's GHES documentation lists built-in authentication, LDAP, SAML and CAS. OIDC is not listed as a workforce sign-in method for GHES. SCIM for GHES requires SAML."),
          quiz("A customer wants every developer account created and removed automatically by the corporate IdP, with no personal accounts used for work. Which model fits?", ["GHEC with personal accounts", "Enterprise Managed Users", "GitHub Enterprise Server only", "Copilot Business"], 1, "EMU makes the enterprise own the accounts and drives their lifecycle from the IdP. (GHES is a hosting choice; Copilot Business is a licence.)"),
          keys(["First find the account model: personal, managed or self-hosted.", "EMU accounts cannot create public content or collaborate outside the enterprise.", "GHES and Copilot are different things."]),
          sources([
            ["GitHub Docs: About Enterprise Managed Users", EMU],
            ["GitHub Docs: Choosing an enterprise type for GitHub Enterprise Cloud", `${GH}/admin/concepts/enterprise-fundamentals/choose-an-enterprise-type`],
            ["GitHub Docs: Identity and access management fundamentals", FUND],
            ["GitHub Docs (GHES): Understanding IAM for enterprises", `${GHES}/admin/managing-iam/understanding-iam-for-enterprises`],
          ]),
        ],
      },
      {
        id: "ghec",
        title: "GHEC with personal accounts: SAML SSO and organization SCIM",
        blocks: [
          p("In this model developers keep their own GitHub account. The enterprise or an organization **requires SAML SSO** before that account may reach private resources. The account still belongs to the individual."),
          list([
            "**SAML SSO** can be configured at the enterprise level or per organization. When enterprise-level SAML is configured, it takes precedence over organization-level configuration.",
            "**SCIM** for this model is documented at the **organization** level for Entra ID, Okta and OneLogin. There is no enterprise-level SCIM outside EMU.",
            "**Tokens and keys** such as classic personal access tokens and SSH keys need separate SSO authorization to reach SSO-protected resources. Fine-grained tokens are authorised at creation.",
            "**Outside collaborators** are not required to use SSO.",
          ]),
          warn("The personal account outlives the job", "Because the account is personal, removing someone from the IdP does **not** delete their GitHub account. It removes their access to the organization's resources. Customers who need accounts to disappear with employment should look closely at EMU."),
          talk("Setting expectations", "\"In this model SSO gates **access to your resources**, but identity stays with the person. If you need the company to own, rename and delete accounts, that is the Enterprise Managed Users conversation.\""),
          quiz("A developer leaves a company that uses GHEC with personal accounts and SAML SSO. What happens to the GitHub account?", ["It is deleted by the IdP automatically", "The account remains personal; organization access is removed", "It is transferred to the new employer", "It becomes an EMU account"], 1, "The account belongs to the individual. The company removes membership and SSO access to its resources."),
          keys(["Personal accounts plus SAML SSO: the person owns the account, the company gates access.", "SCIM is organization-level for this model; supported IdPs are Entra ID, Okta and OneLogin.", "Tokens and SSH keys need SSO authorization for protected resources."]),
          sources([
            ["GitHub Docs: Identity and access management fundamentals", FUND],
            ["GitHub Docs: SAML configuration reference", `${GH}/admin/managing-iam/iam-configuration-reference/saml-configuration-reference`],
            ["GitHub Docs: About authentication with single sign-on", `${GH}/authentication/authenticating-with-single-sign-on/about-authentication-with-single-sign-on`],
          ]),
        ],
      },
      {
        id: "emu",
        title: "Enterprise Managed Users in depth",
        blocks: [
          p("With **EMU**, the IdP is the source of truth. It creates the accounts, sets usernames, controls membership and is the only sign-in route. This lesson covers the supported IdPs, the flow and the limits."),
          dg("emu-flow", "EMU: provisioning, then sign-in", "Step through with Next or Play"),
          h("Partner IdPs and the support matrix"),
          table(
            ["IdP", "SAML", "OIDC", "SCIM", "Notes"],
            [
              ["Microsoft Entra ID", "Yes", "Yes", "Yes", "OIDC is for EMU only; it is not a general sign-in method for all GHEC or GHES. With OIDC, GitHub validates Conditional Access Policy (IP conditions are enforced; device compliance is not)."],
              ["Okta", "Yes", "No", "Yes", "SAML plus SCIM."],
              ["PingFederate", "Yes", "No", "Yes", "SAML plus SCIM."],
              ["Other systems", "SAML 2.0", "No", "SCIM 2.0", "Must meet GitHub's guidelines; support is limited compared with partner IdPs."],
            ],
            "Checked 18 Dec 2026. Confirm status on the GitHub page before committing."
          ),
          warn("One IdP for both jobs", "GitHub recommends a **single partner IdP for both authentication and provisioning**. Okta and Entra ID together for SSO and SCIM, in either order, is explicitly unsupported. A **second arbitrary IdP** cannot be attached to one EMU enterprise, and Entra B2B guests do not change that."),
          warn("Entra OIDC is an EMU feature, not a GitHub-wide one", "Entra ID OIDC applies to Enterprise Managed Users. Do not tell a customer with personal accounts or GHES that they can sign in with Entra OIDC because EMU can."),
          h("What managed users can and cannot do"),
          list([
            "Authenticate **only** through the IdP. GitHub stores no password or 2FA for them; the IdP enforces MFA. The enterprise's setup user is the documented exception.",
            "Cannot create public content or interact outside the enterprise. They can view public repositories read-only.",
            "Cannot sign up for individual Copilot plans; they need seats assigned from the enterprise.",
            "Can be repository collaborators or hold the **guest collaborator** role. These are provisioned managed accounts, **not** Entra B2B guests.",
            "Cannot be invited to other enterprises.",
          ]),
          verified("How sign-in is linked to the provisioned account", "GitHub says that after a managed user authenticates with SAML SSO, GitHub links them to a SCIM-provisioned identity, and the SAML claim and SCIM attribute must match. For Entra ID the claim `http://schemas.microsoft.com/identity/claims/objectidentifier` must match SCIM `externalId`. For other SAML IdPs, `NameID` must match `userName`. The managed username itself is a **separate**, normalised value: see the identifiers module."),
          ask("EMU readiness", "\"Is one IdP the source for both sign-in and provisioning? Do developers need to contribute to public open source with the same account? Are there contractors, partners or acquired companies outside this IdP?\""),
          quiz("Which statement about Entra OIDC for GitHub is correct?", ["It lets any GHEC organization use OIDC login", "It is available for Enterprise Managed Users, not as a general GHEC or GHES login method", "It replaces SCIM", "It works with Okta"], 1, "GitHub documents OIDC SSO for EMU with Entra ID. It is not a blanket option for every GitHub login."),
          keys(["EMU = IdP-owned accounts, one IdP, SAML or OIDC (OIDC only with Entra ID) plus SCIM.", "Managed users cannot create public content or collaborate outside the enterprise.", "Sign-in matching uses claim to externalId (Entra) or NameID to userName (others); the username is separate."]),
          sources([
            ["GitHub Docs: About Enterprise Managed Users", EMU],
            ["GitHub Docs: Abilities and restrictions of managed user accounts", EMU_RESTRICT],
            ["GitHub Docs: REST API endpoints for SCIM (mapping of SAML and SCIM data)", `${GH}/rest/enterprise-admin/scim`],
            ["GitHub Docs: Username considerations for external authentication", USERNAMES],
          ]),
        ],
      },
      {
        id: "ghes",
        title: "GitHub Enterprise Server identity options",
        blocks: [
          p("GHES runs in the customer's environment, so authentication is configured on the instance. The options are different from EMU and from GHEC."),
          table(
            ["Option", "What it means", "Typical customer"],
            [
              ["Built-in authentication", "Accounts and passwords stored on the instance", "Small or isolated deployments"],
              ["LDAP", "The instance checks credentials against a directory such as Active Directory", "On-premises directory, no SAML IdP"],
              ["SAML", "The instance trusts an external IdP for SSO", "Customers with an enterprise IdP"],
              ["CAS", "Central Authentication Service", "Legacy single sign-on setups"],
              ["SCIM (optional)", "Provisioning from an IdP. Requires SAML.", "Customers wanting lifecycle automation on SAML"],
            ]
          ),
          list([
            "GitHub's SCIM for GHES requires SAML. The documented partner IdPs are Microsoft Entra ID, Okta and PingFederate (PingFederate in public preview). Documentation wording about SCIM's release status is not identical on every page, so confirm it for the customer's GHES version.",
            "**Without SCIM**, SAML creates the account by just-in-time (JIT) provisioning the first time someone signs in, and GitHub's SAML page notes that you must manually deactivate accounts at offboarding.",
            "**Two-factor authentication** is not managed on the instance when SAML or CAS is used; the external provider can provide it.",
            "**GitHub Connect** links a GHES instance with GitHub Enterprise Cloud for features such as license synchronisation. It is a linkage, not a shared identity system.",
          ]),
          warn("Do not mix up GHES, GHEC and Copilot", "GHES is hosted by the customer. GitHub Enterprise Cloud is hosted by GitHub. Copilot is a cloud service whose licences are assigned through GitHub's cloud platform. A disconnected, bring-your-own-model Copilot CLI setup exists, but it is a different thing. Treat 'GHES' and 'Copilot' as two separate topics that connect through documented options."),
          quiz("Which of these is listed as a GHES workforce authentication option?", ["OIDC login with Entra ID", "LDAP", "Passkeys only", "SCIM without SAML"], 1, "GHES lists built-in, LDAP, SAML and CAS. SCIM is an optional add-on to SAML."),
          keys(["GHES authentication: built-in, LDAP, SAML, CAS.", "SCIM for GHES needs SAML; check the IdP and version.", "GitHub Connect links instances; it does not merge identity."]),
          sources([
            ["GitHub Docs (GHES): About SAML for enterprise IAM", `${GHES}/admin/managing-iam/understanding-iam-for-enterprises/about-saml-for-enterprise-iam`],
            ["GitHub Docs (GHES): About user provisioning with SCIM", `${GHES}/admin/managing-iam/provisioning-user-accounts-with-scim/user-provisioning-with-scim-on-ghes`],
          ]),
        ],
      },
      {
        id: "copilot",
        title: "Copilot: licensing versus authentication",
        blocks: [
          p("Copilot confuses identity discussions because **two separate things** happen: the developer **signs in** to GitHub, and an administrator **assigns a Copilot seat** to that account. One does not replace the other."),
          dg("copilot-map", "Who does what for Copilot", "Click a box"),
          table(
            ["Question", "Answered by", "Example"],
            [
              ["Who is this person?", "Authentication: GitHub sign-in, through the IdP for EMU or SAML", "Developer signs in to the IDE with a GitHub account"],
              ["Is this account entitled to Copilot?", "Licensing: a seat assigned by an organization or enterprise admin, or an individual plan", "Seat assigned to a user, team or organization"],
              ["Which features may they use?", "Policy: Copilot settings at organization or enterprise level", "Allow or block features, models or public-code matching"],
            ]
          ),
          h("Where identity helps Copilot rollouts"),
          list([
            "Use **groups or teams** to scope who gets seats.",
            "For EMU, users get seats from the enterprise; they cannot sign up for individual Copilot plans.",
            "The IDE signs in to GitHub with the account; for GHE.com tenants the IDE must be pointed at the enterprise's own domain.",
            "**Seat assignment is not SSO.** An unlicensed user can sign in fine and still get no Copilot.",
          ]),
          warn("Avoid pricing and offer details here", "Plan names, prices and promotional access change often. Use the current GitHub Copilot plans page when you need them; this course deliberately does not quote them."),
          talk("A quick diagnostic", "\"Can they sign in to GitHub? Does that account have a seat? Is the Copilot policy enabled for their organization? Is the IDE signed in with that same account?\" Four questions, in that order."),
          quiz("A developer signs in to GitHub through SSO but Copilot is unavailable in the IDE. What is the first thing to check?", ["The SAML certificate", "Whether that account has a Copilot seat assigned and the policy enabled", "The IdP's password policy", "Whether the developer uses dark mode"], 1, "Sign-in worked, so authentication is fine. Check **licensing and policy** for that account."),
          keys(["Copilot sign-in is GitHub authentication; Copilot access is a seat plus policy.", "EMU users get seats from the enterprise.", "Check seat, policy and the signed-in account in that order."]),
          sources([
            ["GitHub Docs: Abilities and restrictions of managed user accounts", EMU_RESTRICT],
            ["GitHub Docs: Managing GitHub Copilot access for your enterprise", `${GH}/copilot/how-tos/administer-copilot/manage-for-enterprise/manage-access`],
            ["GitHub Docs: Plans for GitHub Copilot", "https://docs.github.com/en/copilot/get-started/plans"],
          ]),
        ],
      },
      {
        id: "creds",
        title: "Credentials: Actions OIDC, GitHub Apps, OAuth apps, PATs and SSH",
        blocks: [
          p("Humans sign in; software and automation use **credentials**. Choosing the right one decides how well access is scoped, how long it lives and who is accountable."),
          table(
            ["Credential", "Acts as", "Lifetime", "Scope", "Use it for"],
            [
              ["Actions OIDC token", "The workflow job (a workload)", "Short-lived, per job", "Defined by trust conditions in the cloud", "Deploying from Actions to a cloud without a stored key"],
              ["GitHub App installation token", "The **app installation**", "Expires after 1 hour", "Only the permissions and repositories granted at installation", "Automation and integrations that should not depend on one person"],
              ["GitHub App user access token", "A **user**, through the app", "Short-lived, can be refreshed", "The app's permissions intersected with the user's", "An app acting on behalf of a user"],
              ["OAuth app token", "The **user**, with scopes", "Until revoked", "Scopes, often broader than a GitHub App needs", "Legacy or simple third-party integrations"],
              ["Personal access token (PAT)", "The **user**", "Fine-grained: expiring; classic: can be long-lived", "Fine-grained: chosen repos and permissions; classic: scopes", "Scripts and tools by one person"],
              ["SSH key", "The **user**, for git over SSH", "Until removed", "Whole account access to what the user can reach", "Git operations from a developer machine"],
              ["Deploy key", "A **repository**", "Until removed", "One repository", "A server pulling a single repo"],
            ],
            "Classic PATs and SSH keys need SSO authorization in SAML-protected organizations."
          ),
          dg("app-token", "GitHub App installation token", "Step through with Next or Play"),
          warn("A GitHub App is not 'just an OAuth app'", "GitHub documents important differences: a GitHub App can act as **itself** through installations, with fine-grained permissions and short-lived tokens, or **on behalf of a user**. An OAuth app always acts as the user and relies on scopes. For automation, GitHub generally recommends GitHub Apps over OAuth apps."),
          verified("Actions OIDC claims", "A workflow needs `permissions: id-token: write` to request the token. Claims include `sub`, `aud`, `repository`, `environment`, `ref` and `job_workflow_ref`. The **cloud provider** decides which claims it trusts; GitHub issues the token. This is workload federation, not workforce login."),
          quiz("Which credential type gives you an access token that acts as the app itself and expires after one hour?", ["A classic PAT", "A GitHub App installation access token", "An SSH key", "An OAuth app token"], 1, "Installation access tokens act as the app installation and expire after one hour."),
          keys(["Use the credential that matches who or what is acting.", "GitHub Apps act as an installation or on behalf of a user; OAuth apps act as the user.", "Actions OIDC lets a job reach a cloud without a stored key."]),
          sources([
            ["GitHub Docs: Differences between GitHub Apps and OAuth apps", "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps"],
            ["GitHub Docs: Generating an installation access token for a GitHub App", "https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app"],
            ["GitHub Docs: OIDC reference for Actions", "https://docs.github.com/en/actions/reference/security/oidc"],
            ["GitHub Docs: Managing your personal access tokens", "https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens"],
          ]),
        ],
      },
      {
        id: "outsiders",
        title: "Contractors, external collaborators and B2B",
        blocks: [
          p("Outside people are where simple identity designs break. The answer depends on the account model, so use the same decision order every time."),
          dg("collab-tree", "How can an outside person get access?", "Answer the questions"),
          table(
            ["Model", "Outside person options", "Watch out"],
            [
              ["GHEC with personal accounts", "Invite their personal account as an **outside collaborator** on specific repositories. Not required to use your SSO.", "You do not control their account; revoke access to the repositories, not the account."],
              ["EMU", "Provision them as a **managed user** from your IdP. A guest collaborator role limits their access.", "Managed users cannot be invited to other enterprises, and an external personal account cannot simply be added."],
              ["GHES", "Create an account on the instance (built-in, LDAP or SAML per configuration).", "Network reachability and the identity source decide feasibility."],
            ]
          ),
          warn("B2B in Entra does not make a second IdP work in GitHub", "An Entra B2B guest exists in **your** tenant. GitHub's documentation shows how Entra guest UPNs are handled when deriving usernames, but it does not provide an end-to-end design for guests in EMU. Treat any guest-based design as something to **pilot**, including username results and deprovisioning."),
          talk("Partners and acquired companies", "\"For each external group, which directory is authoritative? If it is not yours, would you rather create accounts in your IdP, or keep them on a separate GitHub setup with its own boundaries?\""),
          quiz("A partner's developers use their own personal GitHub accounts and the customer runs EMU. What is true?", ["They can be added as outside collaborators like in GHEC", "Managed users cannot collaborate outside the enterprise, so the partner needs a provisioned managed account or a different arrangement", "Their personal accounts become managed users automatically", "Entra B2B removes the problem"], 1, "EMU is closed: partners need managed accounts, or the work must happen somewhere else. B2B does not change that."),
          keys(["Choose the account model first, then the outside-person pattern.", "GHEC: outside collaborators. EMU: provision a managed account. GHES: instance account.", "Pilot any guest design with real records."]),
          sources([
            ["GitHub Docs: Abilities and restrictions of managed user accounts", EMU_RESTRICT],
            ["GitHub Docs: Username considerations for external authentication", USERNAMES],
            ["Microsoft Learn: Properties of a Microsoft Entra B2B collaboration user", `${MS}/en-us/entra/external-id/user-properties`],
          ]),
        ],
      },
    ],
  },

  // -------------------------------------------------------------------- ADO
  {
    id: "ado",
    title: "Azure DevOps",
    icon: "workflow",
    time: 18,
    summary: "Azure DevOps is a separate platform from GitHub. How users, Azure subscriptions and pipelines authenticate, and what is deprecated.",
    outcomes: [
      "Explain that Azure DevOps is not a downstream part of GitHub",
      "Separate Azure DevOps user sign-in, Azure subscription access and pipeline service connections",
      "Know which Azure DevOps authentication options to steer customers away from",
    ],
    lessons: [
      {
        id: "separate",
        title: "Azure DevOps is a separate platform",
        blocks: [
          p("**Azure DevOps** and **GitHub** are two independent platforms. They integrate, but one is **not** a component of the other, and one identity setup does not configure the other."),
          dg("ado-map", "GitHub, Azure DevOps and Entra ID", "Click a box"),
          list([
            "**Integrations exist** in both directions: the Azure Boards app for GitHub, the Azure Pipelines GitHub app, and GitHub service connections.",
            "**Migration exists:** GitHub Enterprise Importer migrates from Azure DevOps Cloud to GitHub. It is a migration path, not a shared identity.",
            "**Identity is configured separately.** An Azure DevOps organization connects to an Entra tenant; GitHub uses its own SSO and provisioning.",
          ]),
          verified("What Microsoft says", "Microsoft's Azure Pipelines documentation states that GitHub and Azure Pipelines are two independent services. Azure DevOps manages its own membership, groups, permissions and access levels, even when the organization is backed by Microsoft Entra ID."),
          talk("A common conversation", "\"Are you moving from Azure DevOps to GitHub, running both, or just connecting Azure Pipelines to GitHub repositories? The identity work is different for each.\""),
          quiz("A customer's Entra tenant is connected to GitHub with SSO and SCIM. Does that configure their Azure DevOps organization?", ["Yes, ADO inherits it", "No. Azure DevOps is a separate platform with its own organization connection, membership and permissions", "Yes, but only for pipelines", "Only if they use Copilot"], 1, "Each platform is configured separately, even when the same Entra tenant is involved."),
          keys(["Azure DevOps and GitHub are separate platforms that integrate.", "Identity, membership and permissions are configured separately in each.", "Migration from ADO Cloud to GitHub exists; shared identity does not."]),
          sources([
            ["Microsoft Learn: Build GitHub repositories with Azure Pipelines", `${MS}/en-us/azure/devops/pipelines/repos/github`],
            ["GitHub Docs: Understand migrations from Azure DevOps to GitHub", "https://docs.github.com/en/migrations/using-github-enterprise-importer/ado/understand-migrations-from-azure-devops-to-github"],
            ["Microsoft Learn: Connect your organization to Microsoft Entra ID", `${MS}/en-us/azure/devops/organizations/accounts/connect-organization-to-azure-ad`],
          ]),
        ],
      },
      {
        id: "auth",
        title: "Three kinds of Azure DevOps authentication",
        blocks: [
          p("'Authentication in Azure DevOps' can mean three different things. Ask which one before you answer."),
          table(
            ["Kind", "What it covers", "Typical mechanism", "Customer question"],
            [
              ["User sign-in to Azure DevOps", "People signing in to the ADO organization", "Microsoft Entra ID (work accounts), or Microsoft accounts for guests where allowed", "Is the organization connected to an Entra tenant? Who can be a member?"],
              ["Access to an Azure subscription", "Whether a person or pipeline can create Azure resources", "Azure RBAC on the **Azure** side", "Who holds roles on the subscription? ADO permissions do not grant them."],
              ["Pipeline service connections", "How a pipeline authenticates to Azure or elsewhere", "Azure Resource Manager service connection; workload identity federation is the recommended method", "Does the connection use a stored secret or federation? Who can use it?"],
              ["Apps calling Azure DevOps APIs", "Tools and integrations", "Microsoft Entra OAuth, service principals or managed identities; PATs for personal use", "Is anything still using legacy Azure DevOps OAuth?"],
            ]
          ),
          dg("ado-wif", "Pipeline to Azure with workload identity federation", "Step through with Next or Play"),
          verified("Deprecations and dates (checked 18 Dec 2026)", "Microsoft documents that the legacy **Azure DevOps OAuth** is deprecated: new registrations stopped on 23 Apr 2025, and removal is described as scheduled for 2026 with **no exact date stated** on the page when checked. Microsoft recommends Microsoft Entra OAuth, or service principals and managed identities for automation. For Azure Resource Manager service connections, workload identity federation is recommended; connections that use the Azure DevOps issuer need to move to the Entra issuer before **1 Jul 2027**. Re-check these pages before quoting dates."),
          warn("Do not confuse the three", "A person can be an Azure DevOps administrator and hold no rights on the Azure subscription. A service connection can reach Azure while the pipeline's author cannot. Treat user sign-in, subscription access and service connections as separate layers."),
          ask("ADO discovery", "\"How do pipelines authenticate to Azure today: a stored secret, a certificate or federation? Are any tools still using Azure DevOps OAuth?\""),
          quiz("Which method does Microsoft recommend for a new Azure Resource Manager service connection?", ["A stored client secret", "Workload identity federation", "A personal access token", "Shared admin password"], 1, "Workload identity federation avoids storing a long-lived secret."),
          keys(["Ask which of the three: user sign-in, Azure access, service connection.", "Workload identity federation is the recommended service-connection approach.", "Legacy Azure DevOps OAuth is deprecated; confirm the dates before quoting."]),
          sources([
            ["Microsoft Learn: Azure DevOps OAuth (deprecation and alternatives)", `${MS}/en-us/azure/devops/integrate/get-started/authentication/azure-devops-oauth`],
            ["Microsoft Learn: Connect to Azure with an Azure Resource Manager service connection", `${MS}/en-us/azure/devops/pipelines/library/connect-to-azure`],
            ["Microsoft Learn: Sign in to Azure DevOps with Microsoft Entra ID", `${MS}/en-us/azure/devops/organizations/accounts/access-with-azure-ad`],
            ["Microsoft Learn: Workload identity federation", `${MS}/en-us/entra/workload-id/workload-identity-federation`],
          ]),
        ],
      },
    ],
  },
];
