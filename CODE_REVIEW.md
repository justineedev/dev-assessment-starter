# Code Review Exercise

Spend no more than 10 minutes reviewing `backend/src/legacy/legacy.ts`.

You do not need to fix the code. Add brief notes below describing issues you noticed and what you would improve.

## Notes

1. **`any` types:** `fakeDb: any` and `(x: any)` in the `find` callback turn off type checking. Typos in fields such as `assignedInspectorId`, or data in the wrong shape, aren't caught at compile time. It should use a typed entity or repository.
2. **Enums aren't declared, so values are hard-coded:**
   - `'Completed'` and `'Inspector'` are written as raw strings, and the result is a plain `pass: boolean`.
   - A typo in any of these silently breaks the logic.
   - It should use enums: `InspectionStatus`, `UserRole`, and an `InspectionResult` of `Pass | Fail`.
3. **Security checks are missing:**
   - **It trusts `role` and `userId` from the request.** Anyone can send `role: 'Manager'` or another user's ID and get past the checks. Identity should come from the authenticated user (the JWT), never from the request body.
   - **The ownership check only runs for Inspectors.** Any other role, including an invalid one, skips it completely.
   - **Nothing checks the role.** Nothing stops a Manager from completing an inspection. This should be restricted to Inspectors with a roles guard.
   - **The responses reveal which inspections exist.** "Not allowed" and "Inspection was not found" tell a caller whether an inspection ID exists. Returning the same not-found response for both avoids leaking that.
4. **Errors are returned instead of thrown:** returning `{ ok: false, message }` means the response can't be mapped to the right HTTP status code (404, 400 or 403), and a caller can easily ignore the failure. It should throw NestJS exceptions such as `NotFoundException`, `BadRequestException` and `ForbiddenException`.
5. **Responsibilities are mixed together:** validation, authorization and business logic all live in one function, and there's no DTO. They should be split up: input validation in a DTO with `class-validator`, access control in guards plus checks against the authenticated user, and the workflow rules in a service.
6. **The nested `if/else` blocks are hard to follow:** early returns or throws (guard clauses) would flatten them and make each rule easier to read.
