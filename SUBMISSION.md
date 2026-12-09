# Submission Notes

## Summary

Implements Issue #37, Safety Inspection Recording, as one feature across the backend and the frontend.

**Backend (`backend/src/inspections`)**

- An `Inspection` entity with the following fields:
  - title and status (`Yet to Start` / `Completed`)
  - creator and assigned Inspector
  - completion data: location, start time, duration in minutes, Pass/Fail result, comments
  - `completedAt` plus created/updated timestamps
- Endpoints:
  - `GET /inspections`: Managers see all inspections, Inspectors only the ones assigned to them. Newest first.
  - `GET /inspections/:id`: inspection details, with the same visibility rules as the list.
  - `POST /inspections` (Manager): create an inspection.
  - `PATCH /inspections/:id/assign` (Manager): assign a `Yet to Start`, unassigned inspection to an Inspector.
  - `PATCH /inspections/:id/complete` (assigned Inspector): record the completion data and mark the inspection `Completed`.
- Request bodies are validated with DTOs and `class-validator`. Business rules live in the service, and the controller stays thin.

**Frontend (`frontend/src`)**

- `main.tsx` is split into `App`, a `NavBar` with Inspections and Locations tabs, and one component per page.
- The Inspections page has:
  - a create form (Managers only)
  - a table showing title, status, inspector, location and result
  - an Assign modal (Managers)
  - a Complete modal (Inspectors)
  - a View modal with all the details
- Every API call goes through the shared `api()` client. It attaches the JWT and shows the backend's error message to the user.

**Testing**

- Backend: `npm test --workspace backend` runs Jest unit tests for `InspectionsService` (13 tests). They cover role-scoped listing, the ownership checks, and the assign and complete rules.
- Frontend: `npm test --workspace frontend` runs Vitest and React Testing Library tests for `InspectionsPage` (5 tests). They cover the empty, list and error states, create, and the controls each role can see.
- I also ran the full workflow by hand as a Manager and as both Inspectors.

## Assumptions

- **Duration is in whole minutes,** and must be a positive integer. The end time can be worked out as `startedAt + durationMinutes`, so I don't store it separately.
- **Status moves one way:** `Yet to Start` → `Completed`. There is no "In Progress" status and no way to reopen a completed inspection.
- **Assignment happens once.** An inspection can't be reassigned after it has an Inspector. That satisfies "at most one Inspector at a time" with the simplest rule.
- **Only the assigned Inspector can complete an inspection.** An unassigned inspection can't be completed.
- **The Inspector records the location when completing,** as the issue specifies. The Manager doesn't choose a location when creating.
- **I added a `title` field** so that an inspection can be identified before it is completed. The Manager provides it on create.
- **All five completion fields are required,** including comments.
- **The start time can't be in the future.** Both the backend and the date picker enforce this.

## Trade-offs / Known Limitations

- **Inspector and location names** in the table are looked up on the frontend from the lists of inspectors and locations, rather than loaded together with the inspections. That keeps the API simple and avoids returning user records (including password hashes) through joined data.
- **`createdAt` and `updatedAt` are set by the MySQL server, which runs in UTC.** Node writes the other dates in local time, so these two read back shifted by the timezone offset. They aren't shown in the UI, so I left this alone rather than migrate the timezone setup. It's flagged below.
- **No edit, delete or reassign.** The issue doesn't ask for them.
- **Pages switch with simple tabs held in component state.** There's no router, and so no URLs for individual pages.
- **The tests are basic,** as the brief asks: service-level unit tests plus one page test file. There are no end-to-end tests.
- **TypeORM `synchronize: true`** comes from the starter. A real deployment would use migrations instead.

## Security Notes

- **Authentication:** the inspections controller is protected by `@UseGuards(JwtAuthGuard, RolesGuard)`. Every endpoint needs a valid JWT; without one the API returns `401`.
- **Roles:** `@Roles(UserRole.Manager)` protects create and assign, and `@Roles(UserRole.Inspector)` protects complete. A wrong role gets `403`. I checked this against the running API.
- **Ownership, enforced in the service rather than only hidden in the UI:**
  - The list is filtered to `assignedInspectorId = currentUser.id` for Inspectors.
  - `GET /inspections/:id` and `complete` return `404` when an Inspector asks for an inspection that isn't assigned to them. Using `404` instead of `403` means other inspections' existence isn't revealed.
  - The current user always comes from the JWT through a `@CurrentUser()` decorator, never from the request body.
- **IDs from the client are treated as untrusted:**
  - `inspectorId` must belong to an existing user with the Inspector role.
  - `locationId` must belong to an existing location.
  - The global `ValidationPipe` uses `whitelist: true`, so fields a DTO doesn't declare are removed.

## AI Usage

I used **Claude Code**, in VS Code. I treated it like a junior helper: I gave it well-defined sub-tasks, reviewed everything it produced, and made the decisions myself.

**Repetitive work:**

- Boilerplate for the inspections module: the entity, DTOs, controller, and module wiring.
- UI modals: Assign, Complete and View.
- TypeScript types for the frontend that mirror the backend's entity and request shapes.
- Small API wrapper functions on top of the shared `api()` client.
- Splitting `main.tsx` into separate pages and a nav bar.

**Spotting vulnerabilities and gaps:** I asked it to flag known gaps and red flags in my code. It pointed out:

- `findBy` returns an array, so my "not found" check never triggered.
- Missing checks that the assigned user is an Inspector and that the location exists.
- A missing ownership check on `complete` and `GET /inspections/:id`.
- An endpoint that was briefly left without its auth guard.

I fixed each one myself.

**Test cases:** it helped me come up with test cases for the service rules and the Inspections page. I wrote and adjusted the final tests.

**Troubleshooting:** it helped with a few environment issues:

- A request sent without a JSON `Content-Type`, which looked like a CORS error.
- A stale Vite cache that left the page blank.
- A UTC versus local-time bug in the date picker.

**How I reviewed the output:**

- I wrote the service business rules myself: create, assign, complete, and the role-scoped listing.
- I read every change and tested it in the running app as both roles.
- I pushed back when the output was more than needed. For example, I cut the API client back to a minimal helper, removed reassignment, and simplified the modal state.
- I made the product decisions myself: no reassignment, the Inspector records the location as the issue states, comments are required, and the timezone issue is documented as a limitation.

## What I Would Improve With More Time

1. **Let Managers edit an inspection,** including its title and assignee, with rules for which edits are allowed in each status.
2. **Reusable UI components,** such as a generic modal and a page shell, plus layout improvements. The three modals currently repeat the same markup.
3. **Toast messages or banners** to confirm that create, assign and complete succeeded.
4. **Mobile responsiveness,** especially for the table and modals, which Inspectors are likely to use on site.
5. **A clearer frontend structure:** feature folders (`features/inspections/...`) with shared components.
6. **Stricter inputs.** For example, number fields should accept only positive integers and reject characters like `e`, `+` and `-`, which `type="number"` currently allows.
7. **Fix the timezone handling.** Store and read all `DATETIME` values in UTC (TypeORM `timezone: 'Z'`) and move existing data across, so that `createdAt` and `updatedAt` are correct.
