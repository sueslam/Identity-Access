import { p, h, list, keys, terms, table, dg, quiz, tip, analogy, warn, talk, ask, verified, sources, GH, GHES, MS } from "./blocks.mjs";

export const microsoftMods = [
  // -------------------------------------------------------------- MICROSOFT
  {
    id: "microsoft",
    title: "Microsoft Entra and Active Directory",
    icon: "organization",
    time: 30,
    summary: "Entra tenants, domains and subscriptions; users, groups and guests; and how on-premises Active Directory fits in.",
    outcomes: [
      "Explain a tenant, a domain and a subscription, and which one is the identity boundary",
      "Separate an enterprise application from an app registration",
      "Describe member users, guest users and what B2B collaboration is not",
      "Place AD DS, Entra Connect, Cloud Sync and AD FS in the right roles",
    ],
    lessons: [
      {
        id: "tenant",
        title: "Tenants, domains and subscriptions",
        blocks: [
          p("Three Microsoft words get used as if they meant the same thing. They do not, and the difference decides how many identity setups a customer really has."),
          dg("tenant-map", "One tenant, many domains and subscriptions", "Click a box"),
          table(
            ["Term", "What it is", "How many?", "Why an SE cares"],
            [
              ["Tenant (Entra directory)", "A dedicated Microsoft Entra instance. It is the **identity boundary**: users, groups, apps and policies live inside it. Identified by a **tenant ID** (a GUID).", "A company may own one or several", "Separate tenants are separate user populations with separate object IDs and policies. Acquisitions create more of them."],
              ["Domain", "A DNS name verified in the tenant. The first one is `name.onmicrosoft.com`; you add and verify custom domains. Users' UPN suffixes come from these.", "Many per tenant", "A domain is a **name**, not a boundary. Two domains can sit in one tenant, and one company can own domains in different tenants."],
              ["Azure subscription", "A billing and resource container for Azure services. It **trusts exactly one tenant** for sign-in and access control.", "Many subscriptions per tenant", "A subscription is **not** an identity boundary. It is where Azure resources live."],
              ["Enterprise application", "The tenant-local **service principal** for an application used in that tenant (a gallery app, GitHub, your own).", "Many per tenant", "This is where SSO and provisioning are configured for GitHub."],
              ["App registration", "The application's definition in its **home** tenant: redirect URIs, permissions, credentials.", "One per app definition", "Used when you build or integrate an app. Enterprise application is the per-tenant instance."],
            ]
          ),
          verified("Microsoft documents the subscription-to-tenant rule", "A subscription trusts **exactly one** Microsoft Entra tenant; a tenant can have many subscriptions. The initial `*.onmicrosoft.com` domain is created with the tenant and starts as the primary domain, but you can verify a custom domain and make it primary."),
          warn("'We use Azure' does not name a tenant", "A customer may have several subscriptions all trusting one tenant, or subscriptions spread over several tenants. For GitHub the question is: **which tenant holds the workforce that will sign in to GitHub, and does it hold all of them?**"),
          ask("Tenant discovery", "\"How many Microsoft Entra tenants do you have, which one is the system of record for employees, and which domains are verified in each?\""),
          quiz("A company has 12 Azure subscriptions. How many identity boundaries must it have at minimum?", ["12", "One tenant at minimum, because each subscription trusts exactly one tenant and a tenant can have many subscriptions", "Zero", "One per domain"], 1, "Subscriptions all trust a tenant. Twelve subscriptions can share one tenant, so the minimum is one."),
          keys(["Tenant = identity boundary. Domain = a verified name. Subscription = Azure resource container.", "A subscription trusts exactly one tenant; a tenant can have many subscriptions.", "Enterprise application is the per-tenant instance; app registration is the definition."]),
          sources([
            ["Microsoft Learn: How Azure subscriptions are associated with Microsoft Entra ID", `${MS}/en-us/entra/fundamentals/how-subscriptions-associated-directory`],
            ["Microsoft Learn: What is Microsoft Entra?", `${MS}/en-us/entra/fundamentals/what-is-entra`],
          ]),
        ],
      },
      {
        id: "users",
        title: "Users, groups, guests and enterprise applications",
        blocks: [
          p("Once you know which tenant matters, look at who is in it and how GitHub gets attached to it."),
          h("Kinds of users"),
          table(
            ["Kind", "What it is", "UPN looks like", "Typical GitHub question"],
            [
              ["Member (cloud-only)", "Created in Entra and mastered there.", "`first.last@contoso.com`", "Easy to provision, attributes edited in Entra."],
              ["Member (synced from AD)", "Created in on-premises AD DS and synchronised. Source of authority is on premises.", "`first.last@contoso.com`", "Fix attribute problems at the source, or the next sync overwrites them."],
              ["Guest (B2B collaboration)", "An external person invited into **your** tenant. A user object exists in the resource tenant.", "`user_fabrikam.com#EXT#@contoso.onmicrosoft.com`", "Can they be provisioned? What would their GitHub username be? Treat them as a special case."],
              ["Service principal / managed identity", "A **workload** identity for software, not a person.", "Not a user", "Used for automation and federation, not for GitHub sign-in."],
            ]
          ),
          warn("B2B guest accounts are not a way to attach a second IdP to GitHub", "An Entra B2B guest is a user **in your tenant** that happens to authenticate somewhere else. That does not mean a second, unrelated identity provider can connect directly to one GitHub Enterprise Managed Users enterprise: GitHub documents a single IdP for an EMU enterprise, and says that using Okta and Entra ID together for SSO and SCIM is unsupported. Plan contractors and partners as a deliberate design choice (see the GitHub module), not as an afterthought."),
          h("Groups and enterprise applications"),
          list([
            "**Groups** are sets of users. Security groups are commonly used to **assign** people to an enterprise application and to scope provisioning.",
            "An **enterprise application** for GitHub holds the SSO configuration (SAML or OIDC), the user and group assignments, and the provisioning settings.",
            "A group in Entra becomes a team or a role in GitHub only through **explicit mapping** (for example SCIM group provisioning for EMU).",
          ]),
          verified("What a guest UPN contains", "Microsoft documents that an invited guest's UPN includes `#EXT#` and the resource tenant's `onmicrosoft.com` domain. GitHub's EMU username guide says that for Entra it takes the characters before the `@` in the UPN, excluding `#EXT#` for guests. A guest's original external address therefore does not simply become their username. Test with real guest records before promising anything."),
          talk("Contractors and partners", "\"Where do contractors live today: inside your tenant as members, as B2B guests, or in a separate directory? Each choice changes how they authenticate to GitHub, what their username would be and how they are removed.\""),
          quiz("Which statement is accurate?", ["A guest in your tenant means you can connect their home IdP directly to your GitHub enterprise", "A B2B guest is a user object in your tenant, and GitHub still sees only your enterprise's single configured IdP", "Guests never have a UPN", "Guests are always service principals"], 1, "The guest is a user object in the resource tenant. It does not add a second IdP to a GitHub enterprise."),
          keys(["Know whether users are cloud-only, synced from AD, or guests.", "B2B guests live in your tenant; they do not add a second IdP to GitHub.", "Group-to-team mapping is explicit configuration, not automatic."]),
          sources([
            ["Microsoft Learn: Properties of a Microsoft Entra B2B collaboration user", `${MS}/en-us/entra/external-id/user-properties`],
            ["Microsoft Learn: Microsoft Graph user resource type", `${MS}/en-us/graph/api/resources/user`],
            ["GitHub Docs: Username considerations for external authentication", `${GH}/admin/managing-iam/iam-configuration-reference/username-considerations-for-external-authentication`],
            ["GitHub Docs: About Enterprise Managed Users", `${GH}/admin/concepts/identity-and-access-management/enterprise-managed-users`],
          ]),
        ],
      },
      {
        id: "hybrid",
        title: "Active Directory, Entra ID, Connect, Cloud Sync and AD FS",
        blocks: [
          p("Many large customers still run **Active Directory Domain Services (AD DS)** on premises. It cannot talk to GitHub on its own. Something has to bridge it to a cloud identity provider."),
          dg("hybrid-map", "Where each Microsoft identity piece sits", "Click a box"),
          table(
            ["", "AD DS", "Microsoft Entra ID", "Entra Connect Sync / Cloud Sync", "AD FS"],
            [
              ["What it is", "On-premises directory and authentication service (forest, domain, OU)", "Cloud identity service and IdP", "Synchronises identities from AD DS to Entra ID", "A separate federation service (security token service)"],
              ["Protocols", "Kerberos, NTLM, LDAP", "SAML, OIDC, OAuth 2.0, SCIM and more", "Not an authentication protocol; moves identity data", "SAML, WS-Federation, OIDC"],
              ["Talks to SaaS apps directly?", "**No.** Needs a federation system such as AD FS, or sync to Entra", "Yes, as IdP", "No, it feeds Entra ID", "Yes, as an IdP for federated apps"],
              ["Typical role in a GitHub project", "System of record for employees on premises", "The IdP GitHub trusts", "Gets on-premises users into Entra ID", "Legacy federation path; Microsoft recommends evaluating a move to Entra"],
            ],
            "AD DS is not a SaaS SAML identity provider."
          ),
          h("Sync versus federation versus authentication method"),
          list([
            "**Synchronisation** copies identity objects and attributes into Entra ID so apps can use them.",
            "**Authentication method** decides where a password is checked. Entra Connect supports password hash synchronisation, pass-through authentication and optional federation.",
            "**Federation** (AD FS) delegates the sign-in itself to an on-premises service.",
          ]),
          verified("Documented Microsoft positions", "Microsoft describes Entra Connect Sync as the full-featured sync engine and Cloud Sync as the lighter, cloud-managed agent for hybrid identity. AD FS is a separate federation service, and Microsoft recommends evaluating migration to Microsoft Entra."),
          warn("Source of authority decides where you fix data", "For a user synchronised from AD DS, the on-premises attribute is the master. Editing it in the Entra portal may be blocked or overwritten on the next sync. If a mapping depends on `employeeId` or a UPN suffix, find out **where** that value is mastered first."),
          ask("Hybrid discovery", "\"Do you synchronise from Active Directory? Which tool, which attribute is the sign-in name, and does anything still authenticate through AD FS?\""),
          quiz("A customer says 'GitHub connects to our Active Directory over SAML'. What is the most accurate follow-up?", ["Confirm: AD speaks SAML natively", "Ask what sits in the middle: Entra ID with synchronisation, or AD FS federation", "Replace AD with GitHub", "Disable MFA"], 1, "AD DS itself uses Kerberos, NTLM and LDAP. SAML to SaaS needs Entra ID (usually with sync) or a federation service like AD FS."),
          keys(["AD DS is a directory, not a SaaS IdP.", "Entra Connect and Cloud Sync synchronise; AD FS federates.", "Know where attributes are mastered before touching mappings."]),
          sources([
            ["Microsoft Learn: Compare Active Directory to Microsoft Entra ID", `${MS}/en-us/entra/fundamentals/compare`],
            ["Microsoft Learn: What is Microsoft Entra Connect?", `${MS}/en-us/entra/identity/hybrid/connect/whatis-azure-ad-connect`],
            ["Microsoft Learn: What is Microsoft Entra Cloud Sync?", `${MS}/en-us/entra/identity/hybrid/cloud-sync/what-is-cloud-sync`],
            ["Microsoft Learn: Active Directory Federation Services overview", `${MS}/en-us/windows-server/identity/ad-fs/ad-fs-overview`],
          ]),
        ],
      },
    ],
  },

  // --------------------------------------------------------------- PRODUCTS
  {
    id: "products",
    title: "Product landscape",
    icon: "apps",
    time: 26,
    summary: "Entra ID, AD, Google, Okta, Duo, authenticators, passkeys and vaults: what each one is for, and what is similar or different.",
    outcomes: [
      "Place any named product into one or more roles",
      "Tell Duo the platform from Duo Mobile the authenticator",
      "Compare Azure Key Vault, HashiCorp Vault and GitHub Actions secrets honestly",
      "Avoid blanket claims about SCIM or GitHub support",
    ],
    lessons: [
      {
        id: "matrix",
        title: "Which product plays which role",
        blocks: [
          p("Customers name products; you need to hear roles. This matrix shows each product's **core** role (filled), **partial or integration-specific** role (half) or **not its job** (empty). Click a row for the nuance."),
          dg("role-matrix", "Product role matrix", "Click a row, or highlight a role"),
          warn("Half-filled means 'check the integration'", "Provisioning, in particular, is never blanket. Whether a product provisions **GitHub specifically** depends on that vendor's GitHub integration page, and sometimes on whether the customer uses EMU or a personal-account organization."),
          table(
            ["Similar to", "Pair", "What is the same", "What is different"],
            [
              ["Similar", "Microsoft Entra ID and Okta Workforce Identity", "Both are cloud IdPs with a directory, SSO, MFA and application provisioning.", "Ecosystem fit, policy engines (Conditional Access in Entra, Okta's own policies), and per-app integrations. GitHub documents each as an EMU partner IdP."],
              ["Similar", "Microsoft Authenticator and Okta Verify", "Phone authenticators with push and code options, tied to their own IdP.", "Each works with its own platform's sign-in. Neither is an IdP."],
              ["Similar", "Azure Key Vault and HashiCorp Vault", "Both store and control access to secrets, keys and certificates.", "Key Vault is an Azure service using Entra and Azure RBAC. HashiCorp Vault is vendor software or service with dynamic secrets and its own auth methods."],
              ["Different", "Duo (the platform) and Duo Mobile", "Related brand.", "Duo includes SSO and policy; Duo Mobile is the authenticator app. Do not say 'Duo' without saying which."],
              ["Different", "Active Directory and Entra ID", "Both are directories with users and groups.", "AD DS is on-premises with Kerberos and LDAP; Entra ID is the cloud IdP with SAML, OIDC and SCIM."],
              ["Different", "A passkey and Google Authenticator", "Both can be part of a sign-in.", "A passkey is a phishing-resistant public-key credential; Google Authenticator generates time-based codes that can be phished."],
              ["Different", "Google Workspace and an EMU partner IdP", "Google can act as a SAML IdP for a GitHub Enterprise Cloud organization.", "Google is not in GitHub's list of EMU partner IdPs, and Google's own GitHub integration page documents SAML for an organization."],
            ]
          ),
          quiz("Which pair is both 'similar' and a fair comparison?", ["Microsoft Authenticator and Active Directory", "Okta Verify and Microsoft Authenticator", "Azure Key Vault and Entra ID", "A passkey and a vault"], 1, "Both are phone authenticator apps tied to their own IdP. The other pairs mix roles."),
          keys(["Hear roles, not product names.", "Many products span roles; list each role separately.", "Provisioning support is per integration, not per vendor."]),
          sources([
            ["GitHub Docs: Enterprise Managed Users (supported IdPs)", `${GH}/admin/concepts/identity-and-access-management/enterprise-managed-users`],
            ["Cisco Duo: Single Sign-On", "https://duo.com/docs/sso"],
            ["Okta: GitHub Enterprise Managed User integration", "https://www.okta.com/integrations/github-enterprise-managed-user/"],
            ["Google: GitHub Enterprise Cloud app for Workspace", "https://knowledge.workspace.google.com/admin/apps/integrations/github-enterprise-cloud-app"],
            ["Microsoft Learn: Compare Active Directory to Microsoft Entra ID", `${MS}/en-us/entra/fundamentals/compare`],
          ]),
        ],
      },
      {
        id: "authenticators",
        title: "Authenticators, Duo and passkeys",
        blocks: [
          p("Authenticators prove a factor to a system that is already trusted to check it. They are the second step, not the identity provider."),
          table(
            ["Product or credential", "What it is", "Works with", "Notes"],
            [
              ["Microsoft Authenticator", "A phone app for push approvals, codes and passwordless sign-in.", "Microsoft Entra ID (and Microsoft accounts)", "A client of the IdP. Entra can require number matching and other controls."],
              ["Okta Verify", "Okta's authenticator app.", "Okta Workforce Identity", "A client of Okta. Not an IdP."],
              ["Google Authenticator", "A TOTP code generator.", "Any service that accepts standard TOTP (RFC 6238)", "Not an IdP and not tied to one platform. Codes are not phishing-resistant."],
              ["Duo Mobile", "Duo's authenticator app for push and passcodes.", "The Duo platform", "Duo Mobile is the **client**. Duo as a platform also includes policy and, as a separate product capability, Duo SSO."],
              ["Cisco Duo SSO", "A SAML and OIDC identity provider within the Duo platform.", "Applications that trust Duo as IdP", "This is the IdP piece. Check the app-specific guide, for GitHub see the lesson on SCIM for the documented limit."],
              ["FIDO2 security key or passkey", "A public-key credential bound to the site's origin.", "Any relying party that supports WebAuthn", "Phishing-resistant. Device-bound keys and synced passkeys have different recovery and portability trade-offs."],
            ]
          ),
          warn("Do not say 'Duo' without saying which Duo", "Duo can mean the **platform** (access policy, MFA, and Duo SSO) or **Duo Mobile** (the authenticator). Only the platform's Duo SSO behaves as an IdP. Duo documents its GitHub Enterprise Cloud SSO integration as **not** supporting SCIM provisioning, and no Duo guide specific to GitHub Enterprise Managed Users was found when this course was checked, so do not assume EMU support."),
          verified("Authenticator unlock", "A passkey or Windows Hello credential is a device-held private key unlocked locally by a PIN or biometric. The relying party sees a signed challenge, not the PIN or fingerprint. See the MFA lesson for why this is not described as two independent factors."),
          ask("Authenticator discovery", "\"Which authenticator do your people use today, and is it tied to one IdP? Are you moving to passkeys or security keys?\""),
          quiz("Which of these can act as a SAML identity provider?", ["Google Authenticator", "Microsoft Authenticator", "Cisco Duo SSO", "Okta Verify"], 2, "Duo SSO is the IdP capability. The other three are authenticator clients."),
          keys(["Authenticators are clients; IdPs issue assertions and tokens.", "Duo the platform and Duo Mobile are different things.", "Passkeys are the phishing-resistant option; TOTP codes are not."]),
          sources([
            ["Microsoft Learn: Microsoft Entra authentication overview", `${MS}/en-us/entra/identity/authentication/overview-authentication`],
            ["Cisco Duo: Single Sign-On", "https://duo.com/docs/sso"],
            ["Cisco Duo: GitHub Enterprise Cloud SSO integration", "https://duo.com/docs/sso-github-enterprise"],
            ["FIDO Alliance: Passkeys", "https://fidoalliance.org/passkeys/"],
            ["RFC 6238: TOTP", "https://www.rfc-editor.org/rfc/rfc6238.html"],
          ]),
        ],
      },
      {
        id: "vaults",
        title: "Azure Key Vault, HashiCorp Vault and Actions secrets",
        blocks: [
          p("These three are often listed together, but they solve different parts of the same problem: where a **non-human secret** lives and how a workload obtains it."),
          table(
            ["", "Azure Key Vault", "HashiCorp Vault", "GitHub Actions secrets"],
            [
              ["What it is", "An Azure service for secrets, keys and certificates", "Secrets management software or service: static and dynamic secrets, PKI, transit encryption", "Encrypted values stored in a repository, environment or organization for workflows"],
              ["Who it authenticates", "Microsoft Entra identities and managed identities, with Azure RBAC", "Its own auth methods, including JWT/OIDC, which can validate GitHub Actions tokens", "Workflows in the scope it is attached to"],
              ["Dynamic or short-lived credentials?", "Stores secrets and keys; issuance model depends on the secret type", "Yes, dynamic secrets are a core feature", "No. It stores values you put in"],
              ["How a workflow gets a value", "Fetch with an Azure identity, often a federated or managed one", "A Vault client or action authenticates, then reads secrets", "Referenced explicitly in the workflow as an input or environment variable"],
              ["Best summarised as", "Secret store inside the Azure trust model", "Secrets broker with dynamic credentials", "Per-repository secret storage and delivery"],
            ]
          ),
          h("Environment variables are a delivery choice, not a sin"),
          p("A secret has to reach the code that needs it. Putting it in an **environment variable** at runtime is common and often acceptable. The question is **scope and exposure**: child processes, crash dumps and logs can leak it. OWASP advises avoiding environment variables where feasible and lists the trade-offs; it does not say they are never allowed. Prefer short-lived credentials from federation, mask values and keep the scope tight."),
          verified("HashiCorp Vault Action", "The official action authenticates to Vault and, by default, exports retrieved secrets as environment variables or step outputs; `exportEnv: false` disables the environment export. Its JWT/OIDC authentication needs `id-token: write` and should constrain issuer, audience and claims."),
          talk("Storage versus identity", "\"Do you want to **store** a cloud credential for your pipeline, or **never have one** by letting the pipeline prove who it is with OIDC federation? The second option moves the work from rotating keys to writing precise trust conditions.\""),
          quiz("A pipeline needs a database password for ten minutes. Which tool class is designed for that?", ["A GitHub Actions secret", "A vault with dynamic secrets", "A SCIM client", "A directory"], 1, "Dynamic secrets (such as HashiCorp Vault's) are issued per request and expire. Actions secrets store static values."),
          keys(["Vaults store and issue secrets; they are not identity providers.", "Environment-variable delivery is a trade-off to scope carefully, not a ban.", "Federation can remove the need to store a long-lived cloud credential at all."]),
          sources([
            ["Microsoft Learn: About Azure Key Vault", `${MS}/en-us/azure/key-vault/general/overview`],
            ["HashiCorp Developer: Vault documentation", "https://developer.hashicorp.com/vault/docs"],
            ["HashiCorp: vault-action", "https://github.com/hashicorp/vault-action"],
            ["GitHub Docs: Using secrets in GitHub Actions", "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-secrets"],
            ["OWASP: Secrets Management Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html"],
          ]),
        ],
      },
    ],
  },
];
