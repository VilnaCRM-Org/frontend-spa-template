# VilnaCRM Product Context

This page describes the CRM product that VilnaCRM frontends built from this
template grow into. It is reference material, not a description of this
repository: the template ships only `src/modules/example`, and none of the
modules, services or pages below exist here.

## Frontend System Context

VilnaCRM ships three frontend products plus a shared library, all behind a
backend-for-frontend (BFF):

```mermaid
flowchart TD
  customer(["Customer<br/>[Person]"])

  website["Website<br/>[Frontend]<br/>Public site with SSR"]
  crm["CRM<br/>[Frontend]<br/>Protected workspace for customers"]
  uiLibrary["UI library<br/>[Frontend]<br/>Shared UI primitives and 404 pages"]
  bff["Backend for frontend<br/>[Backend]<br/>Load balancing, logging, tracing, rate limiting"]

  customer -.-> website
  customer -.-> crm
  website -.-> uiLibrary
  crm -.-> uiLibrary
  website -.-> bff
  crm -.-> bff
```

The CRM frontend is generated from this template. Shared UI lives in
`src/components/` under the `ui-` prefix (`ui-button/index.tsx` exporting
`UIButton`).

## Frontend Module Catalog

Every box below is — or will be — a directory under `src/modules/<kebab>/`.
Names are lowercase kebab-case (enforced by `src-module-name-kebab-case`).

```mermaid
flowchart TD
  uiLibrary["ui-library<br/>(src/components/ui-*)"]

  uiLibrary -.-> user["user<br/>auth, registration, 2FA, profile"]
  uiLibrary -.-> core["core<br/>sidebar, navbar, footer, user menu"]
  uiLibrary -.-> notification["notification"]
  uiLibrary -.-> orders["orders"]
  uiLibrary -.-> integrations["integrations"]
  uiLibrary -.-> ipTelephony["ip-telephony"]
  uiLibrary -.-> userTask["user-task"]
  uiLibrary -.-> search["search"]
  uiLibrary -.-> crmImport["crm-import"]
  uiLibrary -.-> project["project"]
  uiLibrary -.-> payment["payment"]
  uiLibrary -.-> analytics["analytics"]
  uiLibrary -.-> webhook["webhook"]
  uiLibrary -.-> configs["configs"]
  uiLibrary -.-> employees["employees"]
  uiLibrary -.-> dashboards["dashboards"]
  uiLibrary -.-> tariff["tariff"]
  uiLibrary -.-> userOnboarding["user-onboarding"]
  uiLibrary -.-> employment["employment"]
  uiLibrary -.-> product["product"]
  uiLibrary -.-> featureToggle["feature-toggle"]

  dashboards --> salesmanBoard["salesman-board"]
  dashboards --> managementBoard["management-board"]
  project --> crud["crud"]
  product --> crud
  crud --> order["order"]
```

Module composition (`dashboards → salesman-board`, `product → crud`,
`crud → order`) describes the product, not an import this template allows:
`no-cross-module-imports` fails when one module imports another, its `index`
barrel included. Code stays inside `src/modules/<m>/` (`lib/`, `store/`,
`types/`, `utils/`) or moves to a shared layer (`src/components/`,
`src/hooks/`, `src/lib/`).

## Backend Microservices (what repositories call)

The frontend never talks to a microservice directly. It calls the BFF / API
gateway, and the repository layer hides which service answered. The one exception in the CRM
application is the notification broadcast subscription. The CRM's runtime setting
`notificationEventsUrl` (`APP_CONFIG_NOTIFICATION_EVENTS_URL`) supplies the origin of
notification-service, not a full endpoint: the CRM opens the GraphQL subscription `events` over
server-sent events on `/api/graphql` of that origin. While the setting is absent no stream is
opened. This template has no such setting.

- **user-service** (PHP, API Platform) — auth, registration, 2FA, OAuth,
  profile, password reset.
- **payment-service** (PHP, API Platform) — plans, invoices, payment
  provider configs, payment page.
- **core-service** (PHP, API Platform) — products, contacts, projects,
  attributes, tasks, dashboards, search, IP telephony settings,
  integrations.
- **notification-service** (Rust) — real-time event delivery; the CRM reads it
  through the GraphQL subscription `events` over SSE.
- **webhook-service** (Golang) — inbound and outbound webhooks; webhook
  settings per project.
- **analytics-service** (Golang) — analytics collection, dashboards,
  alerting workers.

Each backend has its own database (MariaDB / MongoDB / MemoryDB / Vertica),
cache, and file storage. Those are implementation details the frontend must
not encode — call the BFF and let the service decide.

## CRM Page Composition

`/crm` is composed top-down from `core` module primitives plus feature
modules mounted into `content`:

```mermaid
flowchart TD
  crmPage["crm page<br/>[Component]"]

  crmPage --> navbar["navbar"]
  crmPage --> sidebar["sidebar"]
  crmPage --> header["header"]
  crmPage --> content["content"]

  navbar --> notification["notification"]
  notification --> userMenu["user-menu"]
  userMenu --> userProfileModal["user-profile-modal"]

  sidebar --> projectMod["project [module]"]

  content --> modulesGroup["crm functional modules"]
  modulesGroup --> tasks["tasks"]
  modulesGroup --> validationDashboard["validation-service-dashboard"]
  modulesGroup --> userTasks["user-tasks"]
  modulesGroup --> integration["integration"]
  modulesGroup --> customerProfile["customer-profile"]
  modulesGroup --> ipTelephony["ip-telephony"]
  modulesGroup --> billing["billing"]
  modulesGroup --> smsMarketing["sms-marketing"]
  modulesGroup --> payment["payment"]
  modulesGroup --> product["product"]
  modulesGroup --> userCommunication["user-communication"]
  modulesGroup --> settings["settings"]
  modulesGroup --> integrationApi["integration-with-api"]
```

The `core` module owns navbar, sidebar, header, footer, and user menu
chrome. Feature modules mount under `content` via the router.

## Onboarding Page Composition

```mermaid
flowchart TD
  onboarding["onboarding"] --> stepper["stepper"]
  onboarding --> content["content"]

  content --> billing["billing / plan setup"]
  billing --> tariff["tariff"]
  billing --> payment["payment"]

  content --> crmImport["crm-import"]
  content --> dashboard["dashboard"]
  content --> integrations["integrations"]
  content --> ipTelephony["ip-telephony"]
  content --> employees["employees"]
```

`user-onboarding` orchestrates the flow; each step is a feature module
already documented in the catalog. The layered-architecture diagram at the
top of the architecture skill shows the internal data flow.

## User Module — Auth and Profile Composition

```mermaid
flowchart TD
  twoFA["2fa [component]"] --> twoFADto["2fa-dto [type]"]
  signIn["sign-in [component]"] --> signInDto["sign-in-dto [type]"]
  signUp["sign-up [component]"] --> signUpDto["sign-up-dto [type]"]

  userProfile["user-profile [component]"] --> userEntity["user-entity [type]"]
  userProfile --> basicInfo["basic-info [component]"]
  userProfile --> twoFASection["2fa-section [component]"]
  userProfile --> userPasswordChange["user-password-change [component]"]

  basicInfo --> userBasicInfo["user-basic-info-entity [type]"]
  twoFASection --> twoFAChange["2fa-otp-change-entity [type]"]
  userPasswordChange --> restorePassword["restore-password [component]"]
  restorePassword --> restoreDto["restore-password-dto [type]"]
```

Each component pairs with a typed DTO in `types/`. The DTO is the shape the
repository returns; the component never sees the raw API response.
