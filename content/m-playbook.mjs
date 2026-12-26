import { p, h, list, keys, terms, table, dg, quiz, checklist, flips, tip, analogy, warn, talk, ask, verified, sources, GH, MS } from "./blocks.mjs";

const EMU = `${GH}/admin/concepts/identity-and-access-management/enterprise-managed-users`;
const EMU_RESTRICT = `${GH}/admin/managing-iam/understanding-iam-for-enterprises/abilities-and-restrictions-of-managed-user-accounts`;
const USERNAMES = `${GH}/admin/managing-iam/iam-configuration-reference/username-considerations-for-external-authentication`;

export const playbookMods = [
  {
    id: "playbook",
    title: "Customer playbook",
    icon: "telescope",
    time: 36,
    summary: "Discovery questions, the minimum depth for GitHub, Copilot and Azure DevOps, concrete scenarios, pitfalls and talk tracks.",
    outcomes: [
      "Run a structured identity discovery in under an hour",
      "State the minimum you must know before onboarding GitHub, Copilot or Azure DevOps",
      "Handle acquisitions, contractors, multiple IdPs and open-source needs",
      "Use talk tracks that are accurate and do not overpromise",
    ],
    lessons: [
      {
        id: "discovery",
        title: "The discovery question bank",
        blocks: [
          p("Good discovery is a set of questions that each **remove a wrong assumption**. Use this bank in the order below; it moves from who the people are, to how they sign in, to how they are created and removed."),
          table(
            ["Area", "Ask", "Why it matters", "Red flag"],
            [
              ["IdP and tenants", "Which IdP(s) do you use, and how many Entra tenants or Okta orgs are there?", "EMU uses one IdP; tenants are identity boundaries.", "'We have several' with no plan to consolidate."],
              ["Source of truth", "What system decides who works here? Where is each attribute mastered?", "Fixes must be made at the source, or they are overwritten.", "HR, AD and the IdP disagree."],
              ["Workforce versus workload", "Who signs in: people, pipelines, services, or all three?", "Different credentials and lifecycle.", "Long-lived keys in pipelines."],
              ["Existing accounts", "Do developers already use personal GitHub accounts for work? Any Azure DevOps?", "Decides EMU versus personal accounts, and migration effort.", "Unknown number of shadow accounts."],
              ["Lifecycle and SCIM", "How are joiners, movers and leavers handled today? Is SCIM available for GitHub?", "Provisioning is integration-specific.", "Leavers removed by manual ticket."],
              ["Claims and identifiers", "Which attribute is the sign-in name, the email and the HR number? Are they stable and unique?", "Username and matching depend on them.", "Blank, duplicated or recycled values."],
              ["Guests, contractors, acquisitions", "Who is outside the main directory? Which IdP is authoritative for them?", "EMU does not take a second IdP; guests are a pilot item.", "'We will just invite them as guests.'"],
              ["MFA and access policy", "Where is MFA enforced? Is Conditional Access in use?", "For EMU and SAML, MFA is at the IdP.", "MFA on the portal but not on the GitHub app."],
              ["Licences, seats and permissions", "Who assigns Copilot seats? How do teams and roles map?", "Seat assignment is separate from sign-in.", "Everyone is an owner."],
              ["Cutover and deprovisioning", "How will you test, switch over and roll back? Who removes access when someone leaves?", "Mapping changes and tenant moves are hard to reverse.", "No sandbox, no rollback."],
            ]
          ),
          ask("The opening question", "\"Where do your employees' identities live today, and what is the system of record for who works here?\""),
          ask("The closing question", "\"What would make this rollout fail in the first month?\" Customers usually name an identity problem."),
          tip("Take notes in roles", "Write each answer as a role: *Directory = AD DS, mastered on premises. IdP = Entra ID. MFA = Authenticator. Provisioning = none.* The gaps become your risk list."),
          quiz("Why ask 'where is each attribute mastered'?", ["To pick a protocol", "Because fixes must be made where the value is mastered, or a sync overwrites them", "To choose a vault", "To count licences"], 1, "In hybrid setups the on-premises attribute is the master. Fixing it only in the cloud may be undone."),
          keys(["Discovery proceeds from people, to sign-in, to lifecycle.", "Write answers as roles; the gaps are the risks.", "Ask what would make the rollout fail."]),
          sources([
            ["GitHub Docs: Identity and access management fundamentals", `${GH}/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals`],
            ["GitHub Docs: About Enterprise Managed Users", EMU],
          ]),
        ],
      },
      {
        id: "minimum",
        title: "Minimum depth for GitHub, Copilot and Azure DevOps",
        blocks: [
          p("You do not need to be an identity architect. You need to be accurate on a short list, and to know when to bring a specialist."),
          dg("rollout-map", "A typical rollout: who feeds whom", "Click a box"),
          table(
            ["Product", "You must be able to explain", "Bring a specialist when"],
            [
              ["GitHub Enterprise Cloud", "Account models (personal, EMU, GHES); SAML versus OIDC (OIDC only for Entra with EMU); SCIM scope; one IdP for EMU; what managed users cannot do.", "Multiple IdPs or tenants, mapping changes on live users, migrations between IdPs or tenants."],
              ["GitHub Copilot", "Seat assignment versus sign-in; EMU users get seats from the enterprise; check seat, policy and signed-in account.", "Disconnected or GHES-adjacent setups, or complex policy and model governance."],
              ["Azure DevOps", "It is a separate platform; Entra connection; user sign-in versus Azure access versus service connections; workload identity federation; ADO OAuth deprecation.", "Large service-connection estates, or migration with identity remapping."],
              ["Entra ID and AD", "Tenant versus domain versus subscription; AD DS is not a SaaS IdP; Connect and Cloud Sync synchronise; AD FS federates.", "Complex hybrid federation or multi-forest designs."],
              ["Identifiers", "The jobs of UPN, object ID, employeeId, externalId, NameID and username; there is no universal mapping.", "Any change to mappings in production."],
            ]
          ),
          h("Where the lines are"),
          list([
            "**You can do:** run discovery, explain models, draw the flow, list the checks, and set expectations.",
            "**Validate with documentation:** supported IdPs, claim and attribute pairings, version-specific behaviour.",
            "**Hand off:** production mapping changes, IdP migrations, federation redesign, security reviews.",
          ]),
          verified("What GitHub documents about EMU IdPs", "Partner IdPs are Microsoft Entra ID (SAML or OIDC, plus SCIM), Okta (SAML plus SCIM) and PingFederate (SAML plus SCIM). GitHub recommends a single partner IdP for both authentication and provisioning, and says combining Okta and Entra ID for SSO and SCIM is unsupported. Non-partner systems must use SAML 2.0 and SCIM 2.0 and have limited support."),
          quiz("Which of these is within the minimum depth for a Solutions Engineer?", ["Writing a custom SAML signing library", "Explaining that EMU accepts a single partner IdP and that usernames and durable matching are different values", "Configuring Kerberos delegation", "Tuning LDAP indexes"], 1, "Account models, IdP constraints and identifier roles are the minimum. Specialists handle deep protocol engineering."),
          keys(["Be accurate on account models, IdP rules, seats and separate-platform facts.", "Always verify product specifics in the documentation.", "Hand off live mapping changes and migrations."]),
          sources([
            ["GitHub Docs: About Enterprise Managed Users", EMU],
            ["GitHub Docs: Abilities and restrictions of managed user accounts", EMU_RESTRICT],
            ["Microsoft Learn: Connect your Azure DevOps organization to Microsoft Entra ID", `${MS}/en-us/azure/devops/organizations/accounts/connect-organization-to-azure-ad`],
          ]),
        ],
      },
      {
        id: "scenarios",
        title: "Concrete scenarios",
        blocks: [
          p("Each scenario shows what the customer says, the hidden issue and a defensible next step. Use them as practice before a call."),
          h("Scenario 1: the acquisition with a second tenant"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"We bought a company. They have their own Entra tenant. We want one GitHub enterprise for everyone.\"", "An EMU enterprise uses a single IdP. Two tenants means two identity boundaries, two sets of object IDs and possible username collisions.", "Ask about the target state: consolidate into one tenant, run separate enterprises, or pilot a guest-based design with the username and deprovisioning tests. Do not promise a second IdP."]]
          ),
          h("Scenario 2: Okta for sign-in, Entra for provisioning"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"We use Okta for SSO but Microsoft for provisioning because HR syncs to Entra.\"", "GitHub says Okta plus Entra ID for SSO and SCIM is unsupported in either order, and recommends one partner IdP for both.", "Choose one IdP as the system for both jobs, and feed it from HR. Explain the support position."]]
          ),
          h("Scenario 3: developers already use personal accounts"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"Move everyone to Enterprise Managed Users next quarter.\"", "Managed users are new accounts controlled by the enterprise. They cannot create public content, so open-source activity must be planned separately.", "Inventory accounts and open-source needs, set the migration plan for repositories and history, and decide whether personal accounts remain for public work."]]
          ),
          h("Scenario 4: contractors from a staffing firm"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"Contractors will use their own company logins.\"", "A second IdP cannot connect to one EMU enterprise. Guests in your tenant have `#EXT#` UPNs, no employeeId, and unclear username results.", "Choose: provision managed accounts for them in the main IdP, or keep them in a separate arrangement. Pilot username, MFA and deprovisioning."]]
          ),
          h("Scenario 5: Copilot rolled out but 'not working'"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"SSO works, but developers see no Copilot.\"", "Sign-in is not licensing. Seats, policy or the signed-in account may be wrong.", "Check the seat, the Copilot policy and which account the IDE is signed in with, in that order."]]
          ),
          h("Scenario 6: pipelines deploying to Azure"),
          table(
            ["The customer says", "Hidden issue", "Defensible approach"],
            [["\"We keep a service principal secret in each repository.\"", "Long-lived secrets must be rotated and can leak. Federation avoids storing a cloud key.", "Introduce workload identity federation: Actions OIDC for GitHub, or a workload identity federation service connection in Azure DevOps. Scope trust conditions narrowly."]]
          ),
          quiz("A customer wants two different IdPs connected to the same EMU enterprise. What is the most accurate answer?", ["Yes, add both under SAML", "GitHub documents a single partner IdP for both authentication and provisioning, so plan consolidation or separate enterprises", "Yes, but only with OIDC", "Use Entra B2B guests to avoid the problem entirely"], 1, "A second arbitrary IdP is not a supported pattern. B2B guests do not change that; they are a pilot-only design."),
          keys(["Every scenario hides an identity assumption. Name it.", "Never promise a second IdP, a merged account or a universal mapping.", "Offer options with their consequences."]),
          sources([
            ["GitHub Docs: About Enterprise Managed Users", EMU],
            ["GitHub Docs: Abilities and restrictions of managed user accounts", EMU_RESTRICT],
            ["GitHub Docs: Username considerations for external authentication", USERNAMES],
            ["GitHub Docs: OIDC reference for Actions", "https://docs.github.com/en/actions/reference/security/oidc"],
            ["Microsoft Learn: Connect to Azure with an Azure Resource Manager service connection", `${MS}/en-us/azure/devops/pipelines/library/connect-to-azure`],
          ]),
        ],
      },
      {
        id: "pitfalls",
        title: "Pitfalls and customer talk tracks",
        blocks: [
          p("These are the statements to avoid and the replacements to use. Each one is a place where an earlier, simpler explanation went wrong."),
          table(
            ["Avoid saying", "Why it is wrong", "Say instead"],
            [
              ["\"Active Directory connects to GitHub over SAML.\"", "AD DS does not speak SAML to SaaS. It needs Entra ID with sync, or AD FS.", "\"AD is your directory. Entra ID, or AD FS, is the IdP in front of GitHub.\""],
              ["\"OAuth is how users log in.\"", "OAuth is delegated authorization; OIDC adds login.", "\"OIDC signs the user in, using OAuth underneath.\""],
              ["\"Always use the object ID for GitHub.\"", "Matching and username source are different decisions, and supported mappings matter.", "\"GitHub matches on a documented pair, and builds the username separately. Which fits your data?\""],
              ["\"PIN plus fingerprint is two factors.\"", "They unlock one device-held authenticator.", "\"A passkey is a credential unlocked by a PIN or biometric.\""],
              ["\"Secrets must never be in environment variables.\"", "It is a trade-off, not a ban.", "\"Scope and rotate them, and prefer short-lived credentials.\""],
              ["\"A GitHub App is basically an OAuth app.\"", "Apps can act as an installation with short-lived tokens.", "\"An App can act as itself or on behalf of a user; an OAuth app acts as the user.\""],
              ["\"Azure DevOps is part of GitHub.\"", "They are separate platforms that integrate.", "\"They integrate; each has its own identity and permissions setup.\""],
              ["\"Every vendor supports SCIM for GitHub.\"", "Provisioning is integration-specific.", "\"Let me check the integration page for that vendor and your GitHub model.\""],
              ["\"Entra OIDC works for all GitHub logins.\"", "It is for EMU only.", "\"OIDC with Entra applies to Enterprise Managed Users.\""],
              ["\"Copilot and GHES are the same thing.\"", "They are separate; licences go through GitHub's cloud.", "\"GHES is the platform; Copilot is a service with its own licensing.\""],
            ]
          ),
          flips([
            { front: "The customer says 'just use email'", sub: "Talk track", back: "\"Email is easy to read but can change, be shared or differ from the UPN. What is stable and unique for every person you will provision?\"" },
            { front: "The customer says 'SSO is broken'", sub: "Talk track", back: "\"Can they sign in? Does the account exist? Is it in the right group and team?\" Most 'SSO' problems are provisioning or identifier problems." },
            { front: "The customer asks 'Is it secure?'", sub: "Talk track", back: "\"Which part: who signs in, how strongly they are checked, or what they may do afterwards? Each has its own controls.\"" },
            { front: "The customer asks 'Can we change the mapping later?'", sub: "Talk track", back: "\"Yes, with care: it can rename users and affect links. Test in a sandbox first.\"" },
          ]),
          checklist("firstcall", [
            "Named the account model: personal accounts, EMU or GHES.",
            "Identified the IdP(s), tenants and the system of record.",
            "Asked about workforce, workload and guest identities separately.",
            "Asked where MFA and Conditional Access are enforced.",
            "Listed the identifiers each system uses for a person.",
            "Noted what you must verify in documentation before committing.",
            "Agreed the next step: sandbox test, specialist review or a follow-up discovery.",
          ]),
          quiz("Which phrasing is the most accurate?", ["\"GitHub works with any IdP over SCIM.\"", "\"GitHub documents partner IdPs for EMU and general SAML 2.0 and SCIM 2.0 support with limits; let me check your IdP's integration page.\"", "\"Only Okta works.\"", "\"IdPs are interchangeable.\""], 1, "State what is documented and verify the specific integration."),
          keys(["Replace absolute statements with documented, conditional ones.", "Name the account model first.", "Agree a next step, usually a sandbox test."]),
          sources([
            ["GitHub Docs: About Enterprise Managed Users", EMU],
            ["GitHub Docs: Differences between GitHub Apps and OAuth apps", "https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/differences-between-github-apps-and-oauth-apps"],
            ["Microsoft Learn: Compare Active Directory to Microsoft Entra ID", `${MS}/en-us/entra/fundamentals/compare`],
            ["OWASP: Secrets Management Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html"],
          ]),
        ],
      },
    ],
  },
];
