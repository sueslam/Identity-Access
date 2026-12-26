import { p, h, list, keys, terms, table, dg, quiz, tip, analogy, warn, talk, ask, verified, sources, GH, GHES, MS } from "./blocks.mjs";

export const core = [
  // ------------------------------------------------------------------ START
  {
    id: "start",
    title: "Start here",
    icon: "rocket",
    time: 12,
    summary: "Why identity decides whether a GitHub rollout lands, and the three questions behind every identity conversation.",
    outcomes: [
      "Name the three questions: authentication, authorization, provisioning",
      "Tell a directory, an IdP, an MFA product, a protocol, a vault and a relying app apart",
      "Know how the facts in this course were checked, and where they may have moved",
    ],
    lessons: [
      {
        id: "why",
        title: "Why identity decides the deal",
        blocks: [
          p("Almost every large GitHub, GitHub Copilot or Azure DevOps rollout is gated by identity. Not by git, not by pull requests: by **who the users are, where those identities come from, and who may do what**. A Solutions Engineer who can map the customer's identity landscape in the first call saves weeks of rework later."),
          p("This course assumes no prior identity knowledge. It starts from one mental model and adds one idea at a time, with the exact product behaviour checked against official documentation."),
          h("The one mental model: three questions"),
          list([
            "**Authentication (AuthN):** *Who are you?* Proving an identity. Passwords, MFA, passkeys, SSO.",
            "**Authorization (AuthZ):** *What may you do here?* Roles, teams, scopes, policies. Always evaluated by the app or resource, after you are known.",
            "**Provisioning:** *Should this account exist, with which attributes and groups, and when must it disappear?* Joiner, mover, leaver lifecycle. Usually SCIM or a sync job.",
          ]),
          analogy("Think of it like an office building", "The badge reader at the door is **authentication**. Which floors the badge opens is **authorization**. HR creating the badge on day one, changing it when you move teams and cancelling it when you leave is **provisioning**. A customer can have a perfect badge reader and still have terminated staff holding live badges."),
          dg("triage", "Which of the three questions is this?", "Pick a customer complaint"),
          talk("Reframe 'SSO is broken'", "Most 'SSO problems' are really **provisioning** or **identifier** problems: the user signed in fine, but the account GitHub expected was never created, or was created under a different identifier. Ask *what exactly failed and at which step* before touching any config."),
          quiz("A contractor left six weeks ago but still appears as an active member in GitHub. Which question failed?", ["Authentication", "Authorization", "Provisioning (the leaver step)", "Encryption"], 2, "Their account should have been **deprovisioned** when they left. Authentication only proves who someone is; it does not remove stale accounts."),
          keys(["Identity work splits into AuthN, AuthZ and provisioning.", "Different tools answer different questions: do not blame the wrong layer.", "Ask where in the lifecycle the problem sits before changing configuration."]),
          sources([
            ["GitHub: Identity and access management fundamentals", `${GH}/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals`],
            ["Microsoft Learn: What is Microsoft Entra?", `${MS}/en-us/entra/fundamentals/what-is-entra`],
          ]),
        ],
      },
      {
        id: "cast",
        title: "Who is who: directory, IdP, MFA, protocol, vault, app",
        blocks: [
          p("Customers say 'we use Azure' or 'we use Okta' and mean five different things. Sort every product into one **role** first. Many products play several roles, but the roles themselves are distinct."),
          dg("cast", "The cast of characters", "Click a box"),
          table(
            ["Role", "What it does", "Examples", "Easy to confuse with"],
            [
              ["Directory", "Stores identities and attributes (users, groups, devices).", "Active Directory Domain Services, the Entra ID directory, Okta Universal Directory, Google Cloud Identity directory.", "An IdP. A directory holds the data; an IdP **authenticates and issues tokens**."],
              ["Identity provider (IdP)", "Authenticates the user and tells applications who they are (assertions or tokens).", "Microsoft Entra ID, Okta, Google as SAML IdP, PingFederate, AD FS (federation service), Duo SSO.", "The directory behind it. One product can be both."],
              ["MFA product / authenticator", "Checks an additional factor or a strong credential.", "Microsoft Authenticator, Okta Verify, Google Authenticator, Duo Mobile, FIDO2 security keys and passkeys.", "The IdP. An authenticator app is **not** an IdP."],
              ["Protocol", "The agreed language between systems.", "SAML, OpenID Connect, OAuth 2.x, SCIM, Kerberos, LDAP.", "A product. You do not buy SAML."],
              ["Secret vault", "Stores and issues non-human secrets: keys, tokens, certificates.", "Azure Key Vault, HashiCorp Vault, GitHub Actions secrets.", "A password manager for people, or an IdP."],
              ["Relying application", "Trusts the IdP instead of keeping its own passwords.", "GitHub, Azure DevOps, Copilot (through your GitHub account), Salesforce.", "The IdP. GitHub is a **service provider** in SAML terms."],
            ],
            "Tables scroll sideways inside their own frame on narrow screens."
          ),
          warn("Active Directory is not a SaaS identity provider", "**Active Directory Domain Services (AD DS)** is an on-premises directory that speaks Kerberos, NTLM and LDAP. It does not natively speak SAML or OIDC to SaaS apps. To reach SaaS, you add a federation service such as **AD FS**, or you synchronise identities into **Microsoft Entra ID**, which is the cloud IdP. Never say 'GitHub connects to Active Directory over SAML' without naming the federation or sync piece in the middle."),
          quiz("Microsoft Authenticator is best described as…", ["A directory", "An MFA authenticator app that Entra ID can use", "A SAML identity provider", "A secrets vault"], 1, "Authenticator is a **client** that proves a factor to an IdP such as Entra ID. The IdP is Entra ID itself."),
          keys(["Sort each product into a role before drawing conclusions.", "A directory is not an IdP, and an authenticator app is not an IdP.", "AD DS needs federation or synchronisation to reach SaaS apps."]),
          sources([
            ["Microsoft Learn: Compare Active Directory to Microsoft Entra ID", `${MS}/en-us/entra/fundamentals/compare`],
            ["GitHub: Identity and access management fundamentals", `${GH}/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals`],
          ]),
        ],
      },
      {
        id: "howto",
        title: "How to use this academy, and how facts were checked",
        blocks: [
          p("Work through the modules in order. Each lesson is short, ends with a quick check and lists the official pages behind its product-specific claims. Progress saves automatically, so you can close the canvas and pick up later."),
          list([
            "**Flow diagrams** step through who talks to whom, in order. Press **Next** or **Play**.",
            "**Schemas** show which identifier travels where. Click a value to see what it is for.",
            "**Callouts** mark analogies, watch-outs, customer talk tracks, discovery questions and verified facts.",
            "**Revise** from the sidebar: glossary, flashcards, quiz arena, customer cheat sheet and the full source list.",
          ]),
          verified("What 'verified' means here", "Product-specific claims (supported identity providers, username rules, Copilot access, Azure DevOps authentication) were checked against GitHub Docs, Microsoft Learn and vendor documentation on **18 Dec 2026**, and each lesson links the pages used. Plain explanatory material (what SSO is) is not individually cited."),
          warn("Where this course is deliberately conditional", "Some answers depend on the customer's setup: which identifier to map, whether guests exist, which Copilot plan applies. Where documentation does not give a blanket rule, the lesson says **it depends** and gives the test to run. No licensing or pricing figures are included; confirm those separately."),
          ask("A good first question for any customer", "\"Where do your employees' identities live today, and what is the system of record for who works here?\" The rest of the conversation follows from that answer."),
          quiz("Where should you look first before promising a customer a specific supported identity provider?", ["This course's summary table", "The linked official documentation for that product", "A colleague's memory", "The customer's website"], 1, "Support matrices move. The lesson text teaches the model; the linked pages are the source of truth at the time of the commitment."),
          keys(["Learn the model first, then verify specifics.", "'It depends' answers come with the test that settles them.", "No pricing or licence figures here: check those separately."]),
          sources([
            ["GitHub Docs: Enterprise Managed Users (concepts)", `${GH}/admin/concepts/identity-and-access-management/enterprise-managed-users`],
            ["Microsoft Learn: Microsoft Entra documentation", `${MS}/en-us/entra/`],
          ]),
        ],
      },
    ],
  },

  // ----------------------------------------------------------------- MENTAL
  {
    id: "mental",
    title: "Core ideas",
    icon: "shield-lock",
    time: 28,
    summary: "Authentication, authorization and provisioning in depth, plus SSO, MFA and trust boundaries in plain English.",
    outcomes: [
      "Say which layer owns a failure: IdP, app or lifecycle system",
      "Explain SSO and what it does not do",
      "Describe MFA honestly, including why 'PIN plus fingerprint' is not two server-checked factors",
      "Draw the trust relationships between an IdP, an app and a tenant",
    ],
    lessons: [
      {
        id: "three",
        title: "Authentication, authorization, provisioning in depth",
        blocks: [
          p("The three questions map to three different systems, standards and failure modes. Mixing them up is the single most common reason identity calls go in circles."),
          table(
            ["Question", "Who answers it", "Typical standard", "GitHub example", "What failure looks like"],
            [
              ["Authentication", "The IdP (or GitHub itself for personal accounts)", "SAML, OIDC, passkeys, MFA", "Sign in through the company IdP to reach the enterprise", "Login loop, 'not a member', SAML error page, MFA prompt every time"],
              ["Authorization", "The app, using what it knows about you", "Roles, teams, scopes, policies, OAuth scopes", "Org roles, team access to repositories, token permissions", "'Not found' on a repo you expect, 403 on an API call"],
              ["Provisioning", "A lifecycle system pushing changes into the app", "SCIM 2.0, directory sync", "EMU accounts and team membership from the IdP via SCIM", "No account, wrong username, leavers still active, groups not synced"],
            ]
          ),
          h("Authorization has more than one author"),
          p("In a GitHub deployment, an IdP **group** can feed a GitHub team, and the team's repository permission decides access. So authorization is split: the IdP says *who is in the group*, GitHub says *what the team may do*. When access is wrong, check the group membership first, then the team, then the repository role."),
          analogy("Think of it like a hotel", "The front desk checks your passport (authentication). The key card encodes which rooms you can open (authorization). The reservations system creating your booking when you book and cancelling it at checkout is provisioning. A hotel can accept every guest correctly and still have rooms booked by people who have already left."),
          talk("A useful triage line", "\"Can the user sign in at all? Is the account there? Is it in the right group? Does the group map to a team with the right role?\" Four yes/no questions find most access problems."),
          quiz("A user signs in successfully but cannot see a private repository they expect to access. Which layer do you check first?", ["The MFA method", "Group membership and team or role assignment", "The SAML certificate", "The user's laptop"], 1, "They are **authenticated**, so the problem is **authorization**: group, team or repository role."),
          keys(["Authentication, authorization and provisioning fail in different, recognisable ways.", "Authorization is often split between the IdP (group) and the app (role).", "Work from 'can they sign in' to 'does the account exist' to 'what are they allowed'."]),
          sources([["GitHub: Identity and access management fundamentals", `${GH}/admin/concepts/identity-and-access-management/identity-and-access-management-fundamentals`]]),
        ],
      },
      {
        id: "sso",
        title: "SSO in plain English",
        blocks: [
          p("**Single sign-on (SSO)** means several applications trust one identity provider to authenticate the user, so the user signs in once at the IdP and is then admitted to each app without a separate password for it."),
          analogy("Think of it like a festival wristband", "You prove your identity once at the gate. After that, every stage and food stall only checks the wristband. The stalls never see your ID, and the gate can cancel the wristband centrally."),
          h("What SSO is and is not"),
          list([
            "**It is** one authentication event reused across apps, with central policy such as MFA and session limits.",
            "**It is not** provisioning. SSO can sign a user in to an app that has no account for them. That is a different step.",
            "**It is not** MFA. SSO can sit on top of a password only, or on top of MFA. MFA is a property of how the IdP checks you.",
            "**It is not** authorization. The app still decides what you can do.",
          ]),
          h("Two ways a sign-in starts"),
          table(
            ["Start point", "How it begins", "Typical use"],
            [
              ["SP-initiated", "The user goes to the app, which redirects them to the IdP.", "Most employee sign-ins, including GitHub with SAML or OIDC."],
              ["IdP-initiated", "The user starts from the IdP's app launcher and lands in the app.", "Portals and app tiles. Some apps restrict or discourage it."],
            ]
          ),
          warn("Session length is policy, not magic", "After SSO, the app keeps its own session. How long it lasts, and whether signing out of the IdP signs the user out of the app, depends on the IdP and the app. For GitHub with SAML, the assertion can carry a session expiry; check the SAML reference before promising a number."),
          quiz("Which statement about SSO is correct?", ["SSO creates the user's account in each app", "SSO means one set of credentials checked once by a trusted IdP", "SSO replaces authorization in the app", "SSO always includes MFA"], 1, "SSO centralises **authentication**. Account creation is provisioning; permissions are authorization; MFA is a separate property of the sign-in."),
          keys(["SSO = sign in once at a trusted IdP.", "SSO does not create accounts, grant permissions or guarantee MFA.", "Know whether a flow is SP-initiated or IdP-initiated when debugging."]),
          sources([["GitHub: SAML configuration reference (attributes and session)", `${GH}/admin/managing-iam/iam-configuration-reference/saml-configuration-reference`]]),
        ],
      },
      {
        id: "mfa",
        title: "MFA and authenticators, honestly",
        blocks: [
          p("**Multi-factor authentication (MFA)** requires evidence from more than one category: something you **know** (password), something you **have** (a device or key) and something you **are** (biometric). Real products mix these, and the details matter."),
          table(
            ["Method", "What is checked", "Phishing-resistant?", "Plain note"],
            [
              ["Password", "A secret you know", "No", "Reusable and phishable."],
              ["TOTP code (Google Authenticator, Microsoft Authenticator code, Okta Verify code)", "A time-based code derived from a secret shared with the server", "No", "A fake site can collect the code and replay it in time."],
              ["Push approval (Microsoft Authenticator, Okta Verify, Duo Mobile)", "You approve a prompt on your device", "Not by itself", "Number matching and similar controls reduce prompt-bombing. Still not origin-bound."],
              ["Passkey or FIDO2 security key", "A public-key credential bound to the site's origin", "Yes", "Designed so a lookalike site cannot use it. Synced passkeys and device-bound keys differ in portability."],
            ]
          ),
          h("The honest thing to say about PIN and biometrics"),
          p("A passkey, a Windows Hello credential or a security key holds a **private key on the device**. A PIN or fingerprint **unlocks that key locally**. The server never sees the PIN or biometric; it sees a signed challenge. Standards describe this as the authenticator being *activated* by a local factor."),
          warn("Avoid the slogan 'PIN plus fingerprint = two factors'", "A PIN and a fingerprint are two **ways to unlock one authenticator**, not two independent factors checked by the server. NIST's guidance treats a multi-factor cryptographic authenticator as activated by a PIN or biometric. Say \"the passkey is a device-held credential unlocked by a PIN or biometric\" and let the customer's security team decide how to count it against policy."),
          talk("Customer question: 'Is MFA enough?'", "MFA is a strong baseline. The next question is **which methods**: SMS or codes can be phished; push can be fatigued; passkeys and security keys resist phishing. Where MFA is enforced also matters: for GitHub EMU and SAML, it is enforced at the **IdP**, not in GitHub."),
          quiz("Which method is designed so that a lookalike website cannot reuse it?", ["A six-digit TOTP code", "An SMS code", "A passkey bound to the real site's origin", "A shared password"], 2, "Passkeys (WebAuthn/FIDO2) are public-key credentials scoped to the relying party's origin, which is what makes them phishing-resistant."),
          keys(["MFA categories are know, have and are; real methods vary in strength.", "Passkeys are phishing-resistant; codes and ordinary push are not.", "PIN or biometric is a local unlock for one authenticator, not a second server-side factor."]),
          sources([
            ["NIST SP 800-63B: Authenticators", "https://pages.nist.gov/800-63-4/sp800-63b/authenticators/"],
            ["W3C: Web Authentication Level 3", "https://www.w3.org/TR/webauthn-3/"],
            ["FIDO Alliance: Passkeys", "https://fidoalliance.org/passkeys/"],
            ["Microsoft Learn: Windows Hello for Business overview", `${MS}/en-us/windows/security/identity-protection/hello-for-business/`],
          ]),
        ],
      },
      {
        id: "trust",
        title: "Roles and trust boundaries",
        blocks: [
          p("Every identity system rests on **trust you configure on purpose**. The app trusts a specific IdP, for a specific tenant, to vouch for specific users. If you can say who trusts whom, you can predict what breaks when something changes."),
          dg("trust", "Who trusts whom", "Click a box for the trust relationship"),
          h("Four words to keep straight"),
          terms([
            ["Issuer", "The system that signs the assertion or token, for example your Entra tenant."],
            ["Audience", "Who the token is meant for. An app must reject tokens addressed to someone else."],
            ["Subject", "The user or workload the token is about."],
            ["Claim / attribute", "A fact in the token or assertion: name, email, group, role, tenant."],
          ]),
          h("Roles versus groups versus claims"),
          list([
            "A **group** is a set of people in the directory.",
            "A **role** is a named set of permissions inside an application.",
            "A **claim** is how the IdP tells the app something about the user at sign-in.",
            "Mapping a group to a role is **configuration**. Without it, being in the group changes nothing in the app.",
          ]),
          warn("A tenant is a boundary, not a tag", "An Entra **tenant** is a dedicated identity boundary. Two tenants for the same company are two boundaries with separate users, separate object IDs and separate policies. Acquisitions routinely leave a customer with several."),
          quiz("An app accepts a token whose audience is another app. What went wrong?", ["Nothing, tokens are interchangeable", "The app skipped audience validation", "The user's password expired", "The IdP is offline"], 1, "A token should be accepted only by its intended **audience**. Accepting any valid token is a classic vulnerability."),
          keys(["Trust is configured: app trusts a specific IdP and tenant.", "Issuer, audience, subject and claims are the vocabulary of every token.", "Group-to-role mapping is explicit configuration."]),
          sources([
            ["Microsoft Learn: Subscriptions and their associated directory (tenant)", `${MS}/en-us/entra/fundamentals/how-subscriptions-associated-directory`],
            ["OpenID Connect Core 1.0: ID token", "https://openid.net/specs/openid-connect-core-1_0.html#IDToken"],
          ]),
        ],
      },
    ],
  },

  // -------------------------------------------------------------- PROTOCOLS
  {
    id: "protocols",
    title: "Protocols and tokens",
    icon: "plug",
    time: 34,
    summary: "SAML, OIDC, OAuth 2.x, SCIM, secret vaults and workload identity federation, with simple analogies and precise distinctions.",
    outcomes: [
      "Walk through a SAML sign-in and name what is in the assertion",
      "Explain why OAuth is delegated authorization and what OIDC adds",
      "Tell an ID token from an access token and say who each is for",
      "Describe SCIM and the roles of id, externalId and userName",
      "Separate human OIDC login from workload OIDC federation",
    ],
    lessons: [
      {
        id: "saml",
        title: "SAML: the signed note from the IdP",
        blocks: [
          p("**SAML 2.0** is an XML-based standard for web SSO. The IdP authenticates the user and sends the application a **signed assertion** saying who they are. The application, called the **service provider (SP)**, checks the signature and starts a session."),
          analogy("Think of it like a notarised letter", "You ask the notary (IdP) to vouch for you. They hand you a sealed, signed letter addressed to a specific recipient (the app). The recipient checks the seal and the address. The recipient never learns your password."),
          dg("saml-flow", "SAML SSO, SP-initiated", "Step through with Next or Play"),
          h("What is inside the assertion"),
          terms([
            ["NameID", "The identifier the IdP asserts for the user. Should be persistent. A transient NameID makes some apps re-link the account on every sign-in."],
            ["Attributes", "Extra claims such as email, name or group, if the app asks for them."],
            ["Conditions", "Validity window and the intended audience (the SP entity ID)."],
            ["Signature", "Proves the assertion came from the IdP's signing certificate."],
          ]),
          warn("The three values to copy correctly", "Between IdP and app you exchange an **entity ID**, a **sign-on URL** and an **assertion consumer service (ACS) URL**, plus a signing certificate. A typo in any one gives the generic 'SAML error' page. For GitHub, copy them from the organization or enterprise metadata, never from memory."),
          verified("GitHub detail", "GitHub documents NameID as required and as a **persistent** identifier. A transient format re-links accounts on every sign-in. For an enterprise with Enterprise Managed Users, GitHub normalises the NameID into a username unless one of the documented alternative assertions is supplied."),
          quiz("In SAML, what is GitHub when you configure SSO to your company IdP?", ["The identity provider", "The service provider (SP)", "The directory", "The authenticator"], 1, "GitHub is the **service provider**: it relies on your IdP's assertion."),
          keys(["SAML = signed assertion from IdP to SP via the browser.", "NameID should be persistent; transient IDs cause re-linking.", "Entity ID, ACS URL and certificate must match on both sides."]),
          sources([
            ["GitHub: SAML configuration reference", `${GH}/admin/managing-iam/iam-configuration-reference/saml-configuration-reference`],
            ["OASIS: SAML 2.0 technical overview", "https://docs.oasis-open.org/security/saml/Post2.0/sstc-saml-tech-overview-2.0.html"],
          ]),
        ],
      },
      {
        id: "oidc",
        title: "OAuth 2.x and OpenID Connect",
        blocks: [
          p("These two names are mixed up constantly. Get the split right and a lot of customer jargon becomes clear."),
          table(
            ["", "OAuth 2.0", "OpenID Connect (OIDC)"],
            [
              ["What it is", "A framework for **delegated authorization**", "An **identity layer on top of OAuth 2.0**"],
              ["Answers", "'May this app act for this user on this resource, within these scopes?'", "'Who just signed in?'"],
              ["Main token", "**Access token**, presented to an API", "**ID token**, a signed JWT read by the client"],
              ["Use it for", "Letting one service call another API on a user's behalf", "Signing a user in to an application"],
            ]
          ),
          callout_oauth(),
          analogy("Think of it like a valet key", "A valet key lets someone drive the car, but not open the glovebox or trunk. That is OAuth: limited, delegated access without handing over the master key. OIDC adds a name tag so the valet knows who handed the key over."),
          dg("oidc-flow", "OIDC authorization code flow with PKCE", "Step through with Next or Play"),
          h("ID token versus access token"),
          table(
            ["", "ID token", "Access token"],
            [
              ["Audience", "The **client app** that asked to sign the user in", "The **API** (resource server) being called"],
              ["Purpose", "Tell the app who authenticated, and when", "Authorise a request to an API"],
              ["Who should read it", "The client", "The API. Clients should treat it as opaque"],
              ["Typical lifetime", "Short; used once at sign-in", "Short; refreshed when expired"],
              ["Stable user key (Entra)", "`oid` plus `tid` (not email or UPN)", "Same claims, audience is the API"],
            ]
          ),
          talk("When a customer says 'we use OAuth to log in'", "Politely ask which protocol is actually signing the user in. 'Sign in with…' buttons run **OIDC**, which uses OAuth underneath. The accurate sentence is: *OAuth authorises access; OIDC authenticates the user.*"),
          quiz("Which token should an API check to decide whether a request is allowed?", ["The ID token", "The access token", "The refresh token", "The SAML assertion"], 1, "The **access token** is addressed to the API. The ID token is for the client application."),
          keys(["OAuth = delegated authorization. OIDC = sign-in built on OAuth.", "ID token is for the client; access token is for the API.", "OAuth 2.1 is an IETF working-group draft, not an RFC; PKCE and avoiding legacy grants are already best practice."]),
          sources([
            ["RFC 6749: The OAuth 2.0 Authorization Framework", "https://www.rfc-editor.org/rfc/rfc6749.html"],
            ["OpenID Connect Core 1.0", "https://openid.net/specs/openid-connect-core-1_0.html"],
            ["RFC 7636: PKCE", "https://www.rfc-editor.org/rfc/rfc7636.html"],
            ["IETF Datatracker: OAuth 2.1 (working-group Internet-Draft, not an RFC, on 18 Dec 2026)", "https://datatracker.ietf.org/doc/draft-ietf-oauth-v2-1/"],
            ["Microsoft Learn: ID token claims reference", `${MS}/en-us/entra/identity-platform/id-token-claims-reference`],
          ]),
        ],
      },
      {
        id: "scim",
        title: "SCIM: provisioning that keeps accounts honest",
        blocks: [
          p("**SCIM (System for Cross-domain Identity Management)** is a REST standard for creating, updating and deactivating accounts and group memberships in an application. The IdP or HR system is the SCIM **client**; the application exposes the SCIM **service**."),
          analogy("Think of it like HR's paperwork", "SSO is the door reader. SCIM is HR sending the building a form: 'new person starting', 'she moved to Finance', 'he left today'. Without the forms, the reader still works but the guest list rots."),
          dg("scim-flow", "SCIM lifecycle: join, move, leave", "Step through with Next or Play"),
          h("The three identifiers every SCIM integration juggles"),
          terms([
            ["id", "Assigned by the **service provider** (the app) when the resource is created. The IdP stores it to address the resource later."],
            ["externalId", "Assigned by the **provisioning client** (IdP or HR system). It ties the app's record back to the source record."],
            ["userName", "The user's unique name in the app's namespace. Often the human-readable sign-in or login source."],
          ]),
          verified("How GitHub uses them (EMU)", "For an enterprise with Enterprise Managed Users, GitHub says `externalId` is generated by the SCIM provider and must be unique, `id` is generated by GitHub's SCIM endpoint, and `userName` is generated by the provider, normalised, and must be unique. To link a sign-in to a provisioned identity, GitHub documents matching the SAML `objectidentifier` claim to SCIM `externalId` for Entra ID, and `NameID` to `userName` for other SAML IdPs."),
          warn("Provisioning support is integration-specific", "SCIM is a standard, not a promise. Whether a given vendor product provisions a given app depends on that **specific integration**. Example: Duo documents a GitHub Enterprise SSO integration that explicitly does **not** support SCIM provisioning. Always check the integration page, not the vendor's feature list."),
          quiz("Which SCIM attribute is assigned by the application when it creates the account?", ["externalId", "id", "userName", "displayName"], 1, "`id` is assigned by the **service provider**. `externalId` comes from the provisioning client."),
          keys(["SCIM handles joiner, mover and leaver changes.", "id comes from the app, externalId from the source, userName is the app-visible name.", "SCIM support is per integration; verify each pairing."]),
          sources([
            ["RFC 7643: SCIM Core Schema (id, externalId, userName)", "https://www.rfc-editor.org/rfc/rfc7643.html"],
            ["RFC 7644: SCIM Protocol", "https://www.rfc-editor.org/rfc/rfc7644.html"],
            ["GitHub: REST API endpoints for SCIM (mapping of SAML and SCIM data)", `${GH}/rest/enterprise-admin/scim`],
            ["Duo: GitHub Enterprise SSO integration (no SCIM provisioning)", "https://duo.com/docs/sso-github-enterprise"],
          ]),
        ],
      },
      {
        id: "secrets",
        title: "Secrets, vaults and workload identity",
        blocks: [
          p("People are not the only identities. **Workloads**, meaning pipelines, services, scripts and containers, also need to prove who they are. A **workload identity** represents software; a **user identity** represents a person. The two need different tools."),
          table(
            ["", "Workforce (human) identity", "Workload (software) identity"],
            [
              ["Who", "Employees, contractors, partners", "Pipelines, services, jobs, containers"],
              ["Proves itself with", "Password, MFA, passkey", "Certificate, managed identity, **federated token**, or a stored secret"],
              ["Lifecycle", "Joiner, mover, leaver from HR", "Created and retired by the platform team, often per pipeline"],
              ["GitHub example", "Sign in through the IdP; SCIM-provisioned account", "Actions job obtains an OIDC token to reach a cloud"],
            ]
          ),
          h("Two ways to give a workload access"),
          list([
            "**Store a secret and deliver it.** A **secret vault** such as Azure Key Vault or HashiCorp Vault stores or issues credentials; GitHub Actions secrets store encrypted values for a repository, environment or organization.",
            "**Do not store a long-lived secret at all.** **Workload identity federation** lets the platform vouch for the job and exchange a short-lived token for cloud access.",
          ]),
          dg("workload-oidc", "GitHub Actions OIDC federation to a cloud", "Step through with Next or Play"),
          warn("Same protocol family, different job", "**Human OIDC login** signs a person in to an application through an IdP. **Workload OIDC federation** lets a job present a signed token and trade it for cloud access. The token format is similar; the trust, subject and policy are not. Never tell a customer that enabling one gives them the other."),
          verified("Vaults and environment variables", "A vault **stores and issues** secrets. Delivering a secret to a job as an environment variable is a **delivery choice with trade-offs**, not a forbidden practice: GitHub documents that an Actions secret must be explicitly referenced as an input or environment variable, and the HashiCorp Vault Action exports retrieved secrets as environment variables or outputs by default. OWASP's guidance is to avoid passing secrets through environment variables where feasible because child processes, diagnostics and process inspection can expose them. Choose deliberately and scope tightly."),
          quiz("A customer wants an Actions workflow to deploy to a cloud without storing a cloud key in GitHub. What is the right concept?", ["A personal access token", "Workload identity federation using Actions OIDC", "A shared password in a repository file", "SCIM provisioning"], 1, "Actions can request an OIDC token for the job; the cloud is configured to trust specific claims such as repository and environment and issue short-lived access."),
          keys(["Workload identities represent software; workforce identities represent people.", "Federation removes long-lived secrets; vaults store and issue the ones that remain.", "Environment-variable delivery is a trade-off, not a taboo. Scope and rotate."]),
          sources([
            ["GitHub Docs: OIDC reference for Actions", "https://docs.github.com/en/actions/reference/security/oidc"],
            ["GitHub Docs: Secrets in Actions (concepts)", `${GH}/actions/concepts/security/secrets`],
            ["Microsoft Learn: Workload identity federation", `${MS}/en-us/entra/workload-id/workload-identity-federation`],
            ["Google Cloud: Workload Identity Federation", "https://docs.cloud.google.com/iam/docs/workload-identity-federation"],
            ["HashiCorp: Vault Action for GitHub", "https://github.com/hashicorp/vault-action"],
            ["OWASP: Secrets Management Cheat Sheet", "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html"],
          ]),
        ],
      },
    ],
  },
];

// Small local helper so the OAuth/OIDC lesson reads in one flow.
function callout_oauth() {
  return warn("OAuth alone is not a login protocol", "Pure OAuth 2.0 tells an app that **someone authorised it**, not **who signed in**. Using an access token as proof of identity is a well-known design mistake. Login flows use **OpenID Connect**, which adds the ID token and a standard user-info claim set.");
}
