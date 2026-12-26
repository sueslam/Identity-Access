// Data-driven diagram specs rendered by ui/diagrams.js.
// graph: rows of nodes plus labelled edges. seq: step-through flow. decision: guided questions.
// lineage: identifier schema. matrix: product roles. lab: username collision lab.

export const SPECS = {
  // ------------------------------------------------------------ start / mental
  triage: {
    type: "decision",
    start: "q",
    nodes: {
      q: { q: "What is the **symptom** the customer describes?", hint: "Pick the closest match. The answer is the layer to look at first.", opts: [
        ["Cannot get through the sign-in page: loop, error, MFA problem", "authn"],
        ["Signs in fine, but cannot see or do something", "authz"],
        ["Account missing, duplicated or wrongly named; a leaver is still active", "prov"],
        ["It worked before: a rename, merge or migration happened", "ident"],
      ] },
      authn: { r: { i: "key", t: "Authentication problem", d: "Start at the identity provider.", items: ["Read the **IdP sign-in log** for the failed attempt.", "Check the MFA method, Conditional Access result and session lifetime.", "For SAML, compare entity ID, ACS URL and certificate on both sides.", "For OIDC, check redirect URI, issuer and audience."] } },
      authz: { r: { i: "shield-check", t: "Authorization problem", d: "The user is known. Check what they may do.", items: ["Is the user in the right IdP **group**?", "Does the group map to the right **team or role** in the app?", "Is the repository role or token scope enough for the action?"] } },
      prov: { r: { i: "sync", t: "Provisioning problem", d: "The lifecycle is wrong, not the sign-in.", items: ["Is the user **in scope** of the provisioning job?", "Look at the provisioning log: create, update and deactivate events.", "Check for username collisions, missing attributes or length failures.", "Confirm how and when leavers are deprovisioned."] } },
      ident: { r: { i: "id-badge", t: "Identifier problem", d: "Something that was used as a key changed.", items: ["Did the UPN, email or employeeId change?", "Was the account deleted and recreated, giving a **new object ID**?", "Was a tenant or IdP migrated? Compare normalised usernames and the matching attribute.", "Do not change mappings on a live system without a sandbox test."] } },
    },
  },

  cast: {
    type: "graph",
    intro: "Click any box to see its role, and the arrows that touch it. Many real products play more than one box.",
    rows: [
      [
        { id: "user", t: "Person", s: "signs in", i: "person", k: "user", d: "The human user, signing in from a browser or an IDE." },
        { id: "idp", t: "Identity provider", s: "authenticates", i: "shield-lock", k: "idp", d: "Authenticates the user and tells applications who they are with an assertion or token.", items: ["Examples: Entra ID, Okta, PingFederate, AD FS, Duo SSO.", "Speaks SAML or OIDC to applications."] },
        { id: "dir", t: "Directory", s: "holds identities", i: "database", k: "dir", d: "Stores users, groups and attributes.", items: ["Examples: AD DS, the Entra ID directory, Okta Universal Directory.", "A directory holds data; an IdP authenticates."] },
      ],
      [
        { id: "mfa", t: "Authenticator", s: "proves a factor", i: "passkey-fill", k: "mfa", d: "Proves an additional factor or a strong credential to the IdP.", items: ["Microsoft Authenticator, Okta Verify, Duo Mobile, Google Authenticator, passkeys.", "A client of the IdP, not an IdP."] },
        { id: "app", t: "Relying application", s: "GitHub", i: "mark-github", k: "gh", d: "Trusts the IdP instead of keeping its own passwords. In SAML terms, the **service provider**.", items: ["Also: Azure DevOps, Salesforce, Slack."] },
      ],
      [
        { id: "wl", t: "Workload", s: "pipeline or service", i: "workflow", k: "user", d: "Software that needs an identity: a pipeline job, a service, a script." },
        { id: "vault", t: "Secret vault", s: "stores secrets", i: "key", k: "vault", d: "Stores and issues non-human secrets.", items: ["Azure Key Vault, HashiCorp Vault, GitHub Actions secrets."] },
      ],
    ],
    edges: [
      ["user", "idp", "signs in"],
      ["idp", "dir", "looks up user"],
      ["idp", "mfa", "challenges", { dash: true }],
      ["idp", "app", "SAML or OIDC"],
      ["wl", "app", "token or key"],
      ["wl", "vault", "reads secret"],
    ],
  },

  trust: {
    type: "graph",
    intro: "Trust is configured, not assumed. Click a box to see who trusts whom.",
    rows: [
      [
        { id: "ten", t: "Entra tenant", s: "the issuer", i: "organization", k: "idp", d: "Owns the users and signs the assertions or tokens. The app is configured to trust **this** issuer.", items: ["Identified by a tenant ID.", "Its signing certificate or keys are what the app verifies."] },
        { id: "pol", t: "Conditional Access", s: "policy", i: "shield-check", k: "mfa", d: "Policy the IdP evaluates at sign-in: MFA, location, risk." },
      ],
      [
        { id: "grp", t: "Group", s: "set of users", i: "people", k: "dir", d: "A set of people. It changes nothing in the app until it is assigned or mapped." },
        { id: "sp", t: "Enterprise application", s: "GitHub config in the tenant", i: "apps", k: "app", d: "The tenant-local configuration of SSO and provisioning for GitHub.", items: ["Holds SAML or OIDC settings.", "Holds user and group assignments and the provisioning job."] },
      ],
      [
        { id: "gh", t: "GitHub enterprise", s: "service provider", i: "mark-github", k: "gh", d: "Trusts the tenant's issuer and certificate, and checks the audience.", items: ["Rejects tokens or assertions meant for another audience."] },
        { id: "role", t: "Team or role", s: "permissions in GitHub", i: "shield", k: "vault", d: "What a user may do inside GitHub. Mapping a group to a team is **explicit configuration**." },
      ],
    ],
    edges: [
      ["ten", "sp", "hosts"],
      ["pol", "sp", "applies at sign-in"],
      ["grp", "sp", "assigned to"],
      ["sp", "gh", "signed assertion or token"],
      ["grp", "role", "SCIM group to team", { dash: true }],
      ["role", "gh", "permissions in"],
    ],
  },

  // ---------------------------------------------------------------- protocols
  "saml-flow": {
    type: "seq",
    actors: [
      { id: "u", t: "User", s: "browser", i: "person", k: "user" },
      { id: "sp", t: "GitHub", s: "service provider", i: "mark-github", k: "gh" },
      { id: "idp", t: "Entra ID", s: "identity provider", i: "shield-lock", k: "idp" },
    ],
    steps: [
      { from: "u", to: "sp", t: "Open the enterprise URL", d: "The user goes to GitHub first. This is **SP-initiated** SSO." },
      { from: "sp", to: "u", t: "Redirect to the IdP", d: "GitHub builds a SAML request and redirects the browser to the IdP's sign-on URL." },
      { from: "u", to: "idp", t: "Browser reaches the IdP", d: "The user arrives at the IdP with the request." },
      { at: "idp", t: "Authenticate", d: "The IdP checks the user: password, MFA, Conditional Access. **MFA happens here, not in GitHub.**" },
      { from: "idp", to: "u", t: "Signed assertion", d: "The IdP returns a signed SAML response. It names the user (**NameID**), the audience and a validity window." },
      { from: "u", to: "sp", t: "POST to the ACS URL", d: "The browser posts the assertion to GitHub's **assertion consumer service** URL." },
      { at: "sp", t: "Validate and match", d: "GitHub verifies signature, audience and time, then links the sign-in to the account.", warn: "A transient NameID format makes GitHub re-link on every sign-in." },
      { from: "sp", to: "u", t: "Session starts", d: "The user is signed in. Session length is set by GitHub and the assertion, not by the IdP alone.", dash: true },
    ],
  },

  "oidc-flow": {
    type: "seq",
    actors: [
      { id: "u", t: "User", i: "person", k: "user" },
      { id: "app", t: "Client app", s: "relying party", i: "apps", k: "app" },
      { id: "idp", t: "IdP", s: "authorization server", i: "shield-lock", k: "idp" },
      { id: "api", t: "API", s: "resource server", i: "server", k: "dir" },
    ],
    steps: [
      { from: "u", to: "app", t: "Click sign in", d: "The user starts a sign-in in the client app." },
      { from: "app", to: "idp", t: "Authorization request", d: "The app redirects the browser with `client_id`, `scope=openid`, a `state` and a PKCE **code challenge**." },
      { at: "idp", t: "Authenticate", d: "The IdP authenticates the user, applies MFA and policy, and may ask for consent." },
      { from: "idp", to: "app", t: "Authorization code", d: "The browser returns to the app's redirect URI carrying a short-lived **code**.", dash: true },
      { from: "app", to: "idp", t: "Exchange code", d: "The app calls the token endpoint with the code and the PKCE **code verifier**." },
      { from: "idp", to: "app", t: "Tokens", d: "The IdP returns an **ID token** (who signed in), an **access token** (for the API) and optionally a refresh token.", dash: true },
      { at: "app", t: "Validate ID token", d: "The app checks signature, issuer, audience, expiry and nonce.", warn: "An ID token is for the client. Do not send it to an API." },
      { from: "app", to: "api", t: "Call API", d: "The app sends the **access token** to the API." },
      { at: "api", t: "Validate access token", d: "The API checks audience, scope and signature, then answers." },
    ],
  },

  "scim-flow": {
    type: "seq",
    actors: [
      { id: "hr", t: "HR or directory", s: "source of truth", i: "database", k: "dir" },
      { id: "idp", t: "IdP", s: "SCIM client", i: "sync", k: "idp" },
      { id: "app", t: "GitHub", s: "SCIM service", i: "mark-github", k: "gh" },
    ],
    steps: [
      { from: "hr", to: "idp", t: "New hire", d: "A person and their attributes appear in the directory. This is the **joiner** event." },
      { from: "idp", to: "app", t: "Create user", d: "The IdP sends `POST /Users` with `userName`, `externalId`, name and email." },
      { from: "app", to: "idp", t: "Created with id", d: "GitHub answers with its own SCIM `id`, which the IdP stores to address the record later.", dash: true },
      { from: "hr", to: "idp", t: "Role change", d: "The person moves team. This is the **mover** event." },
      { from: "idp", to: "app", t: "Update", d: "The IdP sends a change to attributes or group memberships." },
      { from: "hr", to: "idp", t: "Termination", d: "The person leaves. This is the **leaver** event." },
      { from: "idp", to: "app", t: "Deprovision", d: "The IdP deactivates or removes the account, depending on what it sends." },
      { at: "app", t: "Soft or hard?", d: "GitHub documents that soft-deprovisioned accounts stay linked, and hard-deprovisioned usernames can be reused for a new account. Accounts cannot be merged." },
    ],
  },

  "workload-oidc": {
    type: "seq",
    actors: [
      { id: "job", t: "Actions job", s: "workload", i: "workflow", k: "user" },
      { id: "gh", t: "GitHub OIDC", s: "token issuer", i: "mark-github", k: "gh" },
      { id: "cloud", t: "Cloud trust", s: "federation service", i: "cloud", k: "idp" },
      { id: "res", t: "Resource", s: "cloud API", i: "server", k: "dir" },
    ],
    steps: [
      { at: "job", t: "id-token: write", d: "The workflow grants itself `permissions: id-token: write`. Without it, no token is issued." },
      { from: "job", to: "gh", t: "Request token", d: "The job asks GitHub's OIDC provider for a token, naming an audience." },
      { from: "gh", to: "job", t: "Signed JWT", d: "The JWT carries claims such as `sub`, `aud`, `repository`, `environment`, `ref` and `job_workflow_ref`.", dash: true },
      { from: "job", to: "cloud", t: "Present JWT", d: "The job presents the token to the cloud's federation service." },
      { at: "cloud", t: "Check trust", d: "The cloud verifies GitHub's signature and compares claims with its trust conditions.", warn: "Trust conditions live in the cloud. A loose `sub` condition lets other repositories in." },
      { from: "cloud", to: "job", t: "Short-lived token", d: "If the claims match, the cloud returns a short-lived access token.", dash: true },
      { from: "job", to: "res", t: "Call the API", d: "The job uses the short-lived token. No long-lived cloud key was stored in GitHub." },
    ],
  },

  // --------------------------------------------------------------- microsoft
  "tenant-map": {
    type: "graph",
    intro: "Domains are names in a tenant. Subscriptions trust a tenant. The tenant is the identity boundary.",
    rows: [
      [
        { id: "d1", t: "Initial domain", s: "contoso.onmicrosoft.com", i: "globe", k: "dir", d: "Created with the tenant as `name.onmicrosoft.com`. It can start as the primary domain; a verified custom domain can become primary." },
        { id: "d2", t: "Custom domain", s: "contoso.com, verified", i: "globe", k: "dir", d: "A verified DNS name. UPN suffixes come from verified domains." },
        { id: "d3", t: "Second custom domain", s: "contoso-eu.com, verified", i: "globe", k: "dir", d: "Another name in the **same tenant**. The same alias can exist under two domains.", items: ["`bob@contoso.com` and `bob@contoso-eu.com` are different UPNs.", "Both normalise to `bob` for an EMU username."] },
      ],
      [
        { id: "ten", t: "Entra tenant", s: "identity boundary, tenant ID", i: "organization", k: "idp", d: "A dedicated Microsoft Entra instance. Users, groups, apps and policies live inside it.", items: ["Identified by a tenant ID (GUID).", "A different tenant is a different boundary with different object IDs."] },
      ],
      [
        { id: "s1", t: "Subscription A", s: "Azure resources", i: "cloud", k: "vault", d: "A billing and resource container. Trusts exactly one tenant." },
        { id: "s2", t: "Subscription B", s: "Azure resources", i: "cloud", k: "vault", d: "A tenant can have many subscriptions." },
        { id: "ent", t: "Enterprise application", s: "GitHub SSO in this tenant", i: "apps", k: "app", d: "The tenant-local service principal for an app. SSO and provisioning to GitHub are configured here.", items: ["An **app registration** is the app's definition in its home tenant."] },
      ],
    ],
    edges: [
      ["d1", "ten", "verified in"],
      ["d2", "ten", "verified in"],
      ["d3", "ten", "verified in"],
      ["s1", "ten", "trusts"],
      ["s2", "ten", "trusts"],
      ["ten", "ent", "hosts"],
    ],
  },

  "hybrid-map": {
    type: "graph",
    intro: "AD DS does not talk to GitHub on its own. Click a box to see the part it plays.",
    rows: [
      [{ id: "adds", t: "AD DS", s: "on-premises directory", i: "server", k: "dir", d: "Hierarchical directory (forest, domain, OU) using Kerberos, NTLM and LDAP.", items: ["Not a SaaS SAML identity provider.", "Often the source of authority for synced users."] }],
      [
        { id: "sync", t: "Entra Connect or Cloud Sync", s: "synchronises", i: "sync", k: "mfa", d: "Copies identities and attributes from AD DS into Entra ID.", items: ["Connect Sync: full-featured sync engine, supports password hash sync, pass-through authentication and optional federation.", "Cloud Sync: lighter, cloud-managed agent."] },
        { id: "adfs", t: "AD FS", s: "federation service", i: "shield-lock", k: "warn", d: "A separate federation service (security token service) that can sign users in to federated apps.", items: ["Microsoft recommends evaluating migration to Entra."] },
      ],
      [{ id: "entra", t: "Microsoft Entra ID", s: "cloud IdP", i: "shield-lock", k: "idp", d: "The cloud identity provider and directory. SSO and SCIM to GitHub are configured here." }],
      [{ id: "gh", t: "GitHub", s: "service provider", i: "mark-github", k: "gh", d: "Trusts Entra ID as IdP via SAML or OIDC, and receives SCIM provisioning." }],
    ],
    edges: [
      ["adds", "sync", "users, groups, attributes"],
      ["adds", "adfs", "authenticates against"],
      ["sync", "entra", "synchronise"],
      ["adfs", "entra", "federation (optional)", { dash: true }],
      ["entra", "gh", "SAML or OIDC, plus SCIM"],
    ],
  },

  // ----------------------------------------------------------------- products
  "role-matrix": {
    type: "matrix",
    intro: "Click a row for the nuance behind the dots. Provisioning in particular is never blanket: check the integration.",
    cols: ["Directory", "IdP or SSO", "MFA or authenticator", "Provisioning", "Secrets"],
    rows: [
      { t: "Microsoft Entra ID", s: "cloud directory and IdP", cells: ["y", "y", "y", "y", "n"], d: "Directory, SAML/OIDC IdP, built-in MFA methods and an application provisioning engine. A documented EMU partner IdP.", items: ["OIDC for GitHub is an EMU feature.", "Provisioning still depends on the specific application integration."] },
      { t: "Active Directory Domain Services", s: "on-premises directory", cells: ["y", "n", "n", "n", "n"], d: "A directory using Kerberos, NTLM and LDAP. It is not a SaaS SAML identity provider; it needs sync to Entra or a federation service." },
      { t: "AD FS", s: "federation service", cells: ["n", "y", "p", "n", "n"], d: "A separate federation service that issues tokens for federated apps and relies on AD DS. MFA is added through configurable providers. Microsoft recommends evaluating migration to Entra." },
      { t: "Google Workspace / Cloud Identity", s: "directory and IdP", cells: ["y", "y", "y", "p", "n"], d: "Documented as a SAML IdP for a GitHub Enterprise Cloud organization. It is **not** in GitHub's list of EMU partner IdPs.", items: ["Google Authenticator is a separate TOTP app, not the IdP.", "Do not assume automatic GitHub provisioning; check Google's integration page."] },
      { t: "Okta Workforce Identity", s: "directory and IdP", cells: ["y", "y", "y", "y", "n"], d: "Cloud IdP, directory, MFA (Okta Verify) and lifecycle provisioning. A documented EMU partner IdP (SAML plus SCIM, no OIDC).", items: ["Separate Okta integrations exist for EMU and for a GitHub Enterprise Cloud organization.", "Okta plus Entra for SSO and SCIM together is unsupported."] },
      { t: "Cisco Duo (platform)", s: "MFA, policy and Duo SSO", cells: ["p", "y", "y", "p", "n"], d: "Includes Duo SSO, a SAML and OIDC IdP, plus MFA and policy. It usually fronts your own directory.", items: ["Duo's GitHub Enterprise Cloud SSO integration documents **no SCIM provisioning**.", "No Duo guide specific to EMU was found when this course was checked."] },
      { t: "Microsoft Authenticator", s: "authenticator app", cells: ["n", "n", "y", "n", "n"], d: "Phone authenticator for push, codes and passwordless sign-in with Entra ID. A client, not an IdP." },
      { t: "Okta Verify", s: "authenticator app", cells: ["n", "n", "y", "n", "n"], d: "Okta's authenticator app. A client of Okta, not an IdP." },
      { t: "Google Authenticator", s: "TOTP codes", cells: ["n", "n", "y", "n", "n"], d: "Generates time-based codes (RFC 6238) for any service that supports TOTP. Not an IdP and not phishing-resistant." },
      { t: "Duo Mobile", s: "authenticator app", cells: ["n", "n", "y", "n", "n"], d: "The Duo authenticator app. It is a client; Duo SSO is the IdP part of the Duo platform." },
      { t: "FIDO2 key or passkey", s: "credential type", cells: ["n", "n", "y", "n", "n"], d: "A phishing-resistant, origin-bound public-key credential, unlocked locally by a PIN or biometric. A credential type, not a product." },
      { t: "Azure Key Vault", s: "Azure secret store", cells: ["n", "n", "n", "n", "y"], d: "Stores secrets, keys and certificates; access through Entra identities, Azure RBAC and managed identities." },
      { t: "HashiCorp Vault", s: "secrets platform", cells: ["n", "n", "n", "n", "y"], d: "Secrets, dynamic credentials, PKI and transit encryption. Its JWT auth method can validate GitHub Actions OIDC tokens when issuer, audience and claims are constrained." },
      { t: "GitHub Actions secrets", s: "per-repo secret storage", cells: ["n", "n", "n", "n", "p"], d: "Encrypted values for a repository, environment or organization. They must be referenced explicitly in a workflow. Storage and delivery, not a full vault: no dynamic secrets." },
    ],
  },

  // ------------------------------------------------------------------- github
  "gh-model": {
    type: "decision",
    start: "q1",
    nodes: {
      q1: { q: "Who should **own** the GitHub accounts?", hint: "Start with ownership, not protocols.", opts: [
        ["The company: accounts created and controlled from the IdP", "emu"],
        ["The people: developers keep personal accounts, the company gates access", "ghec"],
        ["The customer must host GitHub on its own infrastructure", "ghes"],
      ] },
      emu: { q: "Can the company use **one partner IdP** (Entra ID, Okta or PingFederate) for both sign-in and provisioning?", opts: [
        ["Yes", "r-emu"],
        ["No: only a custom SAML 2.0 and SCIM 2.0 system", "r-emu-np"],
        ["Developers must also contribute to public open source with this account", "r-oss"],
      ] },
      "r-emu": { r: { i: "check-circle-fill", t: "Enterprise Managed Users, partner IdP", d: "The paved path.", items: ["SAML or OIDC (OIDC only with Entra ID) plus SCIM.", "Managed users cannot create public content or collaborate outside the enterprise.", "Plan usernames, collisions and guests before the pilot."] } },
      "r-emu-np": { r: { i: "alert", t: "EMU with a non-partner IdP: limited support", d: "Possible, with caveats.", items: ["The system must meet GitHub's SAML 2.0 and SCIM 2.0 guidelines.", "GitHub's support for non-partner systems is limited.", "Test thoroughly and confirm the current position in the docs."] } },
      "r-oss": { r: { i: "alert", t: "EMU does not fit public contribution", d: "Managed users cannot create public content or interact outside the enterprise.", items: ["Consider personal accounts with SAML SSO for those developers.", "Or keep a separate arrangement for open-source work."] } },
      ghec: { r: { i: "person", t: "GHEC with personal accounts and SAML SSO", d: "The person owns the account; the enterprise or organization gates access.", items: ["SAML at the enterprise or organization level.", "SCIM is organization-level (Entra ID, Okta, OneLogin).", "Classic PATs and SSH keys need SSO authorization."] } },
      ghes: { r: { i: "server", t: "GitHub Enterprise Server", d: "Authentication is configured on the instance.", items: ["Built-in, LDAP, SAML or CAS.", "SCIM is optional and requires SAML.", "GHES and Copilot are different things."] } },
    },
  },

  "emu-flow": {
    type: "seq",
    actors: [
      { id: "u", t: "Developer", i: "person", k: "user" },
      { id: "gh", t: "GitHub", s: "EMU enterprise", i: "mark-github", k: "gh" },
      { id: "idp", t: "IdP", s: "e.g. Entra ID", i: "shield-lock", k: "idp" },
    ],
    steps: [
      { from: "idp", to: "gh", t: "SCIM: create managed user", d: "The IdP provisions the account with `userName` and `externalId`. **No account exists until this happens.**" },
      { at: "gh", t: "Username generated", d: "GitHub normalises `userName` and adds `_SHORTCODE`. Collisions or over-length fail here (409 or 400)." },
      { from: "u", to: "gh", t: "Open the sign-in link", d: "The developer opens the enterprise sign-in." },
      { from: "gh", to: "u", t: "Redirect to the IdP", d: "SAML or, for Entra ID, OIDC." },
      { from: "u", to: "idp", t: "Authenticate", d: "MFA and Conditional Access happen at the IdP. GitHub stores no password or 2FA for managed users." },
      { from: "idp", to: "u", t: "Assertion or ID token", d: "Signed proof of who signed in.", dash: true },
      { from: "u", to: "gh", t: "Present it", d: "The browser hands it to GitHub." },
      { at: "gh", t: "Match the account", d: "Entra with SAML: `objectidentifier` claim to `externalId`. Other SAML IdPs: `NameID` to `userName`.", warn: "Sign-in matching and the username are different values." },
      { from: "gh", to: "u", t: "Session as managed user", d: "Access follows the user's organization membership and team roles from provisioning.", dash: true },
    ],
  },

  "copilot-map": {
    type: "graph",
    intro: "Sign-in, seat and policy are three separate things. Click a box.",
    rows: [
      [
        { id: "ide", t: "IDE", s: "VS Code, JetBrains…", i: "terminal", k: "user", d: "Signs in to GitHub with an account, then asks the Copilot service for completions.", items: ["For GHE.com tenants, the IDE must be pointed at the enterprise's own domain."] },
        { id: "acct", t: "GitHub account", s: "who is signed in", i: "person", k: "gh", d: "The identity that Copilot evaluates. For EMU it is the managed user." },
        { id: "svc", t: "Copilot service", s: "answers requests", i: "copilot", k: "app", d: "Checks the account's entitlement and the applicable policy before responding." },
      ],
      [
        { id: "idp", t: "Company IdP", s: "SSO", i: "shield-lock", k: "idp", d: "Authenticates the user to GitHub (EMU or SAML). Does **not** grant Copilot." },
        { id: "seat", t: "Seat assignment", s: "licensing", i: "id-badge", k: "vault", d: "An administrator assigns a seat to a user, team or organization. EMU users get seats from the enterprise." },
        { id: "pol", t: "Copilot policy", s: "settings", i: "sliders", k: "mfa", d: "Organization or enterprise settings that allow or block features." },
      ],
    ],
    edges: [
      ["ide", "acct", "signs in"],
      ["acct", "svc", "entitlement check"],
      ["idp", "acct", "SSO (EMU or SAML)"],
      ["seat", "acct", "licence assigned to"],
      ["pol", "svc", "features allowed"],
    ],
  },

  "app-token": {
    type: "seq",
    actors: [
      { id: "own", t: "Org owner", i: "person", k: "user" },
      { id: "app", t: "GitHub App", s: "your server", i: "apps", k: "app" },
      { id: "gh", t: "GitHub API", i: "mark-github", k: "gh" },
    ],
    steps: [
      { from: "own", to: "gh", t: "Install the app", d: "The owner picks the repositories and the permissions the app receives." },
      { at: "app", t: "Sign a JWT", d: "The app signs a short-lived JWT with its **private key**." },
      { from: "app", to: "gh", t: "Ask for a token", d: "The app calls the installation access token endpoint with the JWT." },
      { from: "gh", to: "app", t: "Installation token", d: "GitHub returns a token that **expires after one hour**, limited to the granted repositories and permissions.", dash: true },
      { from: "app", to: "gh", t: "Call the API", d: "The app acts **as the installation**, not as a person." },
      { at: "gh", t: "Authorise", d: "Only what was granted at installation is allowed. A user access token variant acts on behalf of a user instead." },
    ],
  },

  "collab-tree": {
    type: "decision",
    start: "q1",
    nodes: {
      q1: { q: "Which **account model** does the customer run?", opts: [
        ["GitHub Enterprise Cloud with personal accounts", "r-ghec"],
        ["Enterprise Managed Users", "emu"],
        ["GitHub Enterprise Server", "r-ghes"],
      ] },
      "r-ghec": { r: { i: "person-add", t: "Outside collaborator", d: "Invite the person's personal account to specific repositories.", items: ["They are not required to use your SSO.", "You control repository access, not their account.", "Remove them from the repositories when work ends."] } },
      emu: { q: "Does the person have, or can they be given, an identity in **your** IdP?", hint: "A second IdP cannot connect to one EMU enterprise.", opts: [
        ["Yes: a member or a guest in my tenant", "r-managed"],
        ["No: they only have their own company login", "r-none"],
      ] },
      "r-managed": { r: { i: "check-circle-fill", t: "Provision a managed user", d: "Use the main IdP and SCIM. A guest collaborator role limits access.", items: ["Guests in Entra have `#EXT#` UPNs: pilot the resulting username.", "Plan MFA, access reviews and deprovisioning.", "Managed users cannot be invited to other enterprises."] } },
      "r-none": { r: { i: "alert", t: "Not directly possible in one EMU enterprise", d: "Their personal account cannot simply be added, and a second IdP is not supported.", items: ["Create an identity for them in your IdP, or", "Collaborate in a separate setup with its own boundaries."] } },
      "r-ghes": { r: { i: "server", t: "Instance account", d: "Create an account on the instance using its configured authentication.", items: ["Built-in, LDAP or SAML, per the instance.", "Network access decides whether an outsider can reach it."] } },
    },
  },

  // ---------------------------------------------------------------------- ado
  "ado-map": {
    type: "graph",
    intro: "Two platforms, one tenant. Click a box to see how each connects.",
    rows: [
      [
        { id: "gh", t: "GitHub", s: "repos, Actions, Copilot", i: "mark-github", k: "gh", d: "Has its own organizations, accounts, SSO and provisioning." },
        { id: "ado", t: "Azure DevOps", s: "Boards, Repos, Pipelines", i: "workflow", k: "app", d: "A separate platform with its own organizations, membership, groups, permissions and access levels.", items: ["GitHub and Azure Pipelines are two independent services."] },
      ],
      [
        { id: "entra", t: "Microsoft Entra ID", s: "one tenant", i: "shield-lock", k: "idp", d: "The same tenant can sit behind both, but each platform is **configured separately**.", items: ["GitHub: SAML or OIDC (EMU) and SCIM.", "Azure DevOps: the organization is connected to the tenant."] },
        { id: "arm", t: "Azure subscription", s: "Azure resources", i: "cloud", k: "vault", d: "Where Azure resources live. Access is governed by Azure RBAC, not by Azure DevOps permissions." },
      ],
    ],
    edges: [
      ["gh", "ado", "integrations", { both: true }],
      ["entra", "gh", "SSO and SCIM"],
      ["entra", "ado", "tenant connection"],
      ["ado", "arm", "service connection"],
    ],
  },

  "ado-wif": {
    type: "seq",
    actors: [
      { id: "pipe", t: "Pipeline job", s: "Azure Pipelines", i: "workflow", k: "user" },
      { id: "ado", t: "Azure DevOps", s: "service connection", i: "plug", k: "app" },
      { id: "entra", t: "Entra ID", s: "federated credential", i: "shield-lock", k: "idp" },
      { id: "az", t: "Azure", s: "resources", i: "cloud", k: "dir" },
    ],
    steps: [
      { at: "pipe", t: "Task uses the connection", d: "A pipeline task references an Azure Resource Manager service connection that uses **workload identity federation**." },
      { from: "pipe", to: "ado", t: "Request OIDC token", d: "Azure DevOps issues a signed token whose subject identifies the organization, project and service connection." },
      { from: "pipe", to: "entra", t: "Present the token", d: "The task presents it to Entra ID as proof of workload identity." },
      { at: "entra", t: "Match credential", d: "Entra compares issuer, subject and audience with the federated credential configured on the app or managed identity." },
      { from: "entra", to: "pipe", t: "Short-lived access token", d: "No client secret was stored; the token expires quickly.", dash: true },
      { from: "pipe", to: "az", t: "Call Azure", d: "Azure RBAC decides what the identity may do. Authorise individual pipelines to use the connection." },
    ],
  },

  // --------------------------------------------------------------- identifiers
  "id-lineage": {
    type: "lineage",
    person: "Alex Rivera, cloud member, shortcode octo",
    intro: "Click any value to see its job and the values it travels with. Use the role chips to see only keys, sign-in names, display values or generated values.",
    cols: [
      { t: "Entra ID user", s: "the directory object", i: "shield-lock", fields: [
        { id: "oid", n: "Object ID", v: "4b7e1c52-0d3a-…-d7e3", role: "key", rel: ["sa-oid", "scim-ext"], d: "GUID for this user object. Immutable for the object's lifetime; a recreated user gets a new one. Pair it with the tenant ID across tenants." },
        { id: "tid", n: "Tenant ID", v: "c91d0a74-…", role: "ctx", rel: ["oid"], d: "Identifies the tenant. Needed with the object ID when you have more than one tenant." },
        { id: "upn", n: "UPN", v: "alex.rivera@contoso.com", role: "login", rel: ["nameid", "scim-user"], d: "Sign-in name, `alias@verified-domain`. Unique in the tenant, changeable, and may differ from email." },
        { id: "mail", n: "Email", v: "alex.rivera@contoso.com", role: "display", d: "A contact address. It may or may not equal the UPN. Do not use as a key." },
        { id: "emp", n: "employeeId", v: "E104233", role: "hr", rel: ["scim-user"], d: "Optional HR value. Entra does not document enforcing uniqueness or default population, so check it for every in-scope user." },
        { id: "dn", n: "Display name", v: "Alex Rivera", role: "display", d: "A label for people. Not unique or stable." },
      ] },
      { t: "SAML assertion", s: "what the IdP sends", i: "key", fields: [
        { id: "nameid", n: "NameID", v: "alex.rivera@contoso.com", role: "login", rel: ["upn"], d: "The persistent identifier asserted to the app. Entra defaults to the UPN; the source is selectable. Transient formats cause re-linking." },
        { id: "sa-oid", n: "objectidentifier claim", v: "4b7e1c52-0d3a-…-d7e3", role: "key", rel: ["oid", "scim-ext"], d: "The claim GitHub matches to SCIM `externalId` for Entra ID with SAML." },
      ] },
      { t: "SCIM request", s: "what the IdP provisions", i: "sync", fields: [
        { id: "scim-ext", n: "externalId", v: "4b7e1c52-0d3a-…-d7e3", role: "key", rel: ["oid", "sa-oid"], d: "Assigned by the provisioning client. Must match the SAML claim for Entra with SAML." },
        { id: "scim-user", n: "userName", v: "alex.rivera@contoso.com", role: "login", rel: ["upn", "gh-user"], d: "Becomes the GitHub username after normalisation. Chosen by your mapping, separate from the matching key." },
        { id: "scim-id", n: "id", v: "a6f3…c9 (GitHub-generated)", role: "gen", d: "Assigned by GitHub's SCIM endpoint. The IdP stores it to address the record." },
      ] },
      { t: "GitHub (EMU)", s: "the account", i: "mark-github", fields: [
        { id: "gh-user", n: "Username", v: "alex-rivera_octo", role: "gen", rel: ["scim-user"], d: "Normalised `userName` plus `_SHORTCODE`. Dots become dashes. Limited to 39 characters including the underscore and shortcode." },
      ] },
    ],
  },

  "collision-lab": {
    type: "lab",
    note: "Models the documented EMU rules for **member-style** identifiers: take the part before `@` (or after `\\`), turn non-alphanumerics into dashes, reject leading, trailing and repeated dashes, append `_shortcode`, fail over-length with 400 and duplicates with 409. It does **not** model guest `#EXT#` handling, and it compares names case-insensitively as a cautious assumption. It is an illustration: GitHub's docs are authoritative.",
    presets: [
      { name: "Same alias, two domains", code: "octo", text: "bob@contoso.com\nbob@contoso-eu.com\nalice@contoso.com" },
      { name: "Punctuation collapses", code: "octo", text: "alex.rivera@contoso.com\nalex-rivera@contoso-eu.com\nalex_rivera@contoso-uk.com\nCONTOSO\\alex.rivera" },
      { name: "Too long", code: "octo", text: "maria.fernanda.gonzalez.villanueva.ortiz@contoso.com\nsam.lee@contoso.com\nanna.maria.kowalczyk-nowak@contoso.com" },
      { name: "Dash rules", code: "octo", text: "-jordan@contoso.com\njo..hn@contoso.com\nsam.@contoso.com\nsam@contoso.com" },
    ],
  },

  "map-tree": {
    type: "decision",
    start: "q1",
    nodes: {
      q1: { q: "Is this a **new** EMU deployment, or are there **live users** or a migration?", hint: "Existing deployments need change control.", opts: [
        ["New: nothing is provisioned yet", "q2"],
        ["Existing: users are live and handles are in use", "r-live"],
        ["Migrating to a new IdP or tenant", "r-migrate"],
      ] },
      q2: { q: "Does the default **UPN prefix** give clean, unique handles for every in-scope user?", hint: "Remember that this is the *username source*, separate from the durable match key.", opts: [
        ["Yes: after normalisation there are no duplicates, dash problems or length overruns", "r-upn"],
        ["No: prefixes collide across domains, or are messy (acquisitions, multi-domain)", "q3"],
      ] },
      q3: { q: "Is a candidate attribute such as **employeeId** present, governed and unique for **everyone** who will be provisioned?", opts: [
        ["Yes", "r-expr"],
        ["No: contractors or others are blank", "r-fix"],
      ] },
      "r-upn": { r: { i: "check-circle-fill", t: "Keep the UPN-prefix source", d: "Run the checks, then proceed.", items: ["Compute normalised usernames for all users: zero duplicates, all within length.", "Keep the documented matching pair unchanged: `objectidentifier` to `externalId` for Entra with SAML.", "Document who owns changes to UPNs."] } },
      "r-expr": { r: { i: "check-circle-fill", t: "Use a custom attribute or expression for the **username only**", d: "GitHub documents a custom attribute or expression as a fix for collisions.", items: ["For example, first name, last name and employeeId.", "Keep the durable matching attribute as documented.", "Check length and dash rules after normalisation, in a sandbox."] } },
      "r-fix": { r: { i: "alert", t: "Fix the data first, or choose another attribute", d: "Do not build usernames on an attribute that is blank for some users.", items: ["Populate and govern the attribute for everyone, or", "pick another attribute you can validate for all in-scope users."] } },
      "r-live": { r: { i: "shield-check", t: "Treat as a controlled change", d: "Changing the mapping updates existing managed usernames, but not activity history.", items: ["Test in a sandbox enterprise first.", "Plan communication, links and integrations that use the old handle.", "Do not change the durable match attribute without GitHub's guidance.", "Have a rollback plan."] } },
      "r-migrate": { r: { i: "sync", t: "Follow GitHub's migration guide", d: "IdP migration matches the **normalised userName** against existing GitHub usernames.", items: ["If normalised usernames would change, GitHub says a new enterprise is needed. Confirm on the page.", "A new tenant means new object IDs.", "Compare identifiers before cutover."] } },
    },
  },

  // ----------------------------------------------------------------- playbook
  "rollout-map": {
    type: "graph",
    intro: "Follow the arrows from the source of truth to the cloud. Click a box for what you must be able to explain.",
    rows: [
      [{ id: "hr", t: "HR or AD DS", s: "system of record", i: "database", k: "dir", d: "Decides who works here. Attributes should be fixed **here** if this is where they are mastered." }],
      [{ id: "idp", t: "IdP", s: "Entra ID, Okta or PingFederate", i: "shield-lock", k: "idp", d: "Authenticates, enforces MFA and policy, and provisions. For EMU, use one partner IdP for both jobs." }],
      [
        { id: "gh", t: "GitHub enterprise", s: "EMU or organizations", i: "mark-github", k: "gh", d: "Receives SSO and SCIM. Owns usernames, teams and repository roles." },
        { id: "ado", t: "Azure DevOps", s: "separate platform", i: "workflow", k: "app", d: "Connected to the Entra tenant on its own. Not configured through GitHub." },
      ],
      [
        { id: "cop", t: "Copilot seats", s: "licensing and policy", i: "copilot", k: "mfa", d: "Assigned after accounts exist. Separate from sign-in." },
        { id: "act", t: "Actions workflows", s: "workloads", i: "terminal", k: "user", d: "Automation that needs a workload identity." },
      ],
      [{ id: "cloud", t: "Cloud", s: "Azure, AWS, GCP", i: "cloud", k: "vault", d: "Trusts the workflow's OIDC token under conditions you set. No stored key needed." }],
    ],
    edges: [
      ["hr", "idp", "sync or HR-driven provisioning"],
      ["idp", "gh", "SSO + SCIM"],
      ["idp", "ado", "tenant connection"],
      ["gh", "cop", "seat assignment"],
      ["gh", "act", "runs"],
      ["act", "cloud", "OIDC federation"],
    ],
  },
};
