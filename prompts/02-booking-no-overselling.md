Strict TDD, one slice only.

Write ONE failing test in server/tests/bookings.test.ts: create an event with 1 seat, book it as user A and expect 201, then try to book it as user B and expect 409 with a clear error message.

Run the test and show me it failing for the right reason, not a compile error.

Only after that, write the minimum code to pass: the Prisma models for Event and Booking, a POST /api/events/:eventId/bookings route, and a database transaction that only decrements remaining seats when they are above zero.

Run the test again and show me the output.

No UI, no auth, no styling in this step. Do not write any implementation before the test exists.

Response:
Context
Let me first explore the project structure to understand what's already there.

1 directory listed
incubyte-booking
6 files read
schema.prisma
setup.ts
health.test.ts
app.ts
package.json
vitest.config.ts
Good — models already exist in the schema. Now let me check what's in src/lib and src/routes:

1 directory listed
src
All three directories are empty. The schema already has Event and Booking models. Now I have everything I need.

Step 1 — Write the failing test
The test needs no auth (per your instructions), so I'll use raw userId in the request body.

Writing the single failing test before any implementation exists.

bookings.test.ts
+44
-0

Undo
Step 2 — Run the test (expect it to fail, not a compile error)
Running tests to see the failing test output before any implementation.

shell

Completed
npm run test --workspace=server 2>&1

> server@1.0.0 test
> vitest run

[33mThe CJS build of Vite's Node API is deprecated. See https://vite.dev/guide/troubleshooting.html#vite-cjs-node-api-deprecated for more details.[39m
[1m[7m[36m RUN [39m[27m[22m [36mv2.1.9 [39m[90mc:/Users/srava/dev/incubyte-booking/server[39m

Prisma schema loaded from prisma\schema.prisma
Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 38ms

Running generate... (Use --skip-generate to skip the generators)
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 39ms
Running generate... (Use --skip-generate to skip the generators)
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 145ms
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 217ms

 [31m笶ｯ[39m tests/bookings.test.ts [2m([22m[2m0 test[22m[2m)[22m
 [32mâ[39m tests/health.test.ts [2m([22m[2m1 test[22m[2m)[22m[90m 84[2mms[22m[39m
[31m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1m[7m Failed Suites 1 [27m[22m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[39m

[31m[1m[7m FAIL [27m[22m[39m tests/bookings.test.ts[2m [ tests/bookings.test.ts ][22m
[31m[1mError[22m: Failed to load url ../src/lib/prisma (resolved id: ../src/lib/prisma) in C:/Users/srava/dev/incubyte-booking/server/tests/bookings.test.ts. Does the file exist?[39m
[90m [2m笶ｯ[22m loadAndTransform ../node_modules/vite/dist/node/chunks/dep-BK3b2jBa.js:[2m51969:17[22m[39m

[31m[2m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1/1]竡ｯ[22m[39m

[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[32m1 passed[39m[22m[90m (1)[39m
[2m   Start at [22m 12:14:33
[2m   Duration [22m 7.00s[2m (transform 142ms, setup 10.22s, collect 989ms, tests 84ms, environment 1ms, prepare 533ms)[22m

npm error Lifecycle script `test` failed with error:
npm error code 1
npm error path c:\Users\srava\dev\incubyte-booking\server
npm error workspace server@1.0.0
npm error location c:\Users\srava\dev\incubyte-booking\server
npm error command failed
npm error command C:\WINDOWS\system32\cmd.exe /d /s /c vitest run

The suite fails because ../src/lib/prisma doesn't exist yet — that's a module-not-found error, not a compile error per se, but it's a loader error rather than the 404 assertion I want. I need to create the prisma singleton first so the test can actually run and fail on the 404/409 assertion. That's the minimal prerequisite — it's not "implementation", it's the test infrastructure the test itself imports.

Step 3 — Minimum implementation
3a. Prisma singleton (test infrastructure)
Prisma client singleton — required by the test's beforeEach, not the route.

prisma.ts
+3
-0

Undo
Now re-run so the test loads and fails on the actual assertion (404 from the missing route):

Re-run to confirm the test now fails on the right assertion (404 not 201), not a loader error.

shell

Completed
npm run test --workspace=server 2>&1

> server@1.0.0 test
> vitest run

[33mThe CJS build of Vite's Node API is deprecated. See https://vite.dev/guide/troubleshooting.html#vite-cjs-node-api-deprecated for more details.[39m
[1m[7m[36m RUN [39m[27m[22m [36mv2.1.9 [39m[90mc:/Users/srava/dev/incubyte-booking/server[39m

Prisma schema loaded from prisma\schema.prisma
Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"


The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 51ms

Running generate... (Use --skip-generate to skip the generators)
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 40ms
Running generate... (Use --skip-generate to skip the generators)
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 140ms
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 199ms
┌─────────────────────────────────────────────────────────┐
│  Update available 5.22.0 -> 8.0.0-rc.42                 │
│                                                         │
│  This is a major update - please follow the guide at    │
│  https://pris.ly/d/major-version-upgrade                │
│                                                         │
│  Run the following to update                            │
│    npm i --save-dev prisma@latest                       │
│    npm i @prisma/client@latest                          │
└─────────────────────────────────────────────────────────┘
┌─────────────────────────────────────────────────────────┐
│  Update available 5.22.0 -> 8.0.0-rc.42                 │
│                                                         │
│  This is a major update - please follow the guide at    │
│  https://pris.ly/d/major-version-upgrade                │
│                                                         │
│  Run the following to update                            │
│    npm i --save-dev prisma@latest                       │
│    npm i @prisma/client@latest                          │
└─────────────────────────────────────────────────────────┘
 [32mâ[39m tests/health.test.ts [2m([22m[2m1 test[22m[2m)[22m[90m 62[2mms[22m[39m
 [31m笶ｯ[39m tests/bookings.test.ts [2m([22m[2m1 test[22m[2m | [22m[31m1 failed[39m[2m)[22m[90m 146[2mms[22m[39m
[31m   [31mÃ[31m POST /api/events/:eventId/bookings[2m > [22mreturns 201 for user A and 409 for user B when only 1 seat exists[90m 145[2mms[22m[31m[39m
[31m     â expected 404 to be 201 // Object.is equality[39m
[31m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1m[7m Failed Tests 1 [27m[22m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[39m

[31m[1m[7m FAIL [27m[22m[39m tests/bookings.test.ts[2m > [22mPOST /api/events/:eventId/bookings[2m > [22mreturns 201 for user A and 409 for user B when only 1 seat exists
[31m[1mAssertionError[22m: expected 404 to be 201 // Object.is equality[39m

[32m- Expected[39m
[31m+ Received[39m

[32m- 201[39m
[31m+ 404[39m

[36m [2m笶ｯ[22m tests/bookings.test.ts:[2m35:25[22m[39m
    [90m 33| [39m      [33m.[39m[34msend[39m({ userId[33m:[39m [34m1[39m })[33m;[39m
    [90m 34| [39m
    [90m 35| [39m    [34mexpect[39m(resA[33m.[39mstatus)[33m.[39m[34mtoBe[39m([34m201[39m)[33m;[39m
    [90m   | [39m                        [31m^[39m
    [90m 36| [39m
    [90m 37| [39m    [35mconst[39m resB [33m=[39m [35mawait[39m [34mrequest[39m(app)

[31m[2m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1/1]竡ｯ[22m[39m

[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m   Start at [22m 12:14:52
[2m   Duration [22m 6.56s[2m (transform 114ms, setup 9.74s, collect 1.28s, tests 208ms, environment 1ms, prepare 490ms)[22m

npm error Lifecycle script `test` failed with error:
npm error code 1
npm error path c:\Users\srava\dev\incubyte-booking\server
npm error workspace server@1.0.0
npm error location c:\Users\srava\dev\incubyte-booking\server
npm error command failed
npm error command C:\WINDOWS\system32\cmd.exe /d /s /c vitest run

The test is failing for exactly the right reason:

AssertionError: expected 404 to be 201

Copy
The route doesn't exist yet — the app returns 404. Now writing the minimum code to make it pass.

3b. The booking route with the transaction
Booking route with a transaction that decrements seatsLeft only when > 0, otherwise 409.

bookings.ts
+41
-0

Undo
3c. Mount the route in app.ts
Mount the bookings router on the correct path.

app.ts
+3
-0

Undo
Step 4 — Run the test again
Final test run to confirm both assertions pass.

shell

Completed
npm run test --workspace=server 2>&1

> server@1.0.0 test
> vitest run

[33mThe CJS build of Vite's Node API is deprecated. See https://vite.dev/guide/troubleshooting.html#vite-cjs-node-api-deprecated for more details.[39m
[1m[7m[36m RUN [39m[27m[22m [36mv2.1.9 [39m[90mc:/Users/srava/dev/incubyte-booking/server[39m

Prisma schema loaded from prisma\schema.prisma
Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 49ms
Running generate... (Use --skip-generate to skip the generators)

Your database is now in sync with your Prisma schema. Done in 93ms
Running generate... (Use --skip-generate to skip the generators)
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[GEPERM: operation not permitted, rename 'C:\Users\srava\dev\incubyte-booking\node
_modules\.prisma\client\query_engine-windows.dll.node.tmp11916' -> 
'C:\Users\srava\dev\incubyte-booking\node_modules\.prisma\client\query_engine-wi
ndows.dll.node'
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 164ms

 [32mâ[39m tests/health.test.ts [2m([22m[2m1 test[22m[2m)[22m[90m 61[2mms[22m[39m
[90mstderr[2m | tests/bookings.test.ts[2m > [22m[2mPOST /api/events/:eventId/bookings[2m > [22m[2mreturns 201 for user A and 409 for user B when only 1 seat exists
[22m[39mPrismaClientKnownRequestError: 
Invalid `tx.booking.create()` invocation in
c:\Users\srava\dev\incubyte-booking\server\src\routes\bookings.ts:24:25

  21   data: { seatsLeft: { decrement: 1 } },
  22 });
  23 
â 24 return tx.booking.create(
Foreign key constraint violated: `foreign key`
    at $n.handleRequestError (c:\Users\srava\dev\incubyte-booking\node_modules\[4m@prisma[24m\client\runtime\library.js:121:7315)
    at $n.handleAndLogRequestError (c:\Users\srava\dev\incubyte-booking\node_modules\[4m@prisma[24m\client\runtime\library.js:121:6623)
    at $n.request (c:\Users\srava\dev\incubyte-booking\node_modules\[4m@prisma[24m\client\runtime\library.js:121:6307)
    at l (c:\Users\srava\dev\incubyte-booking\node_modules\[4m@prisma[24m\client\runtime\library.js:130:9633)
    at Proxy._transactionWithCallback (c:\Users\srava\dev\incubyte-booking\node_modules\[4m@prisma[24m\client\runtime\library.js:130:8000)
    at [90mc:\Users\srava\dev\incubyte-booking\server\[39msrc\routes\bookings.ts:11:21 {
  code: [32m'P2003'[39m,
  clientVersion: [32m'5.22.0'[39m,
  meta: { modelName: [32m'Booking'[39m, field_name: [32m'foreign key'[39m }
}

 [31m笶ｯ[39m tests/bookings.test.ts [2m([22m[2m1 test[22m[2m | [22m[31m1 failed[39m[2m)[22m[90m 224[2mms[22m[39m
[31m   [31mÃ[31m POST /api/events/:eventId/bookings[2m > [22mreturns 201 for user A and 409 for user B when only 1 seat exists[90m 209[2mms[22m[31m[39m
[31m     â expected 500 to be 201 // Object.is equality[39m
[31m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1m[7m Failed Tests 1 [27m[22m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[39m

[31m[1m[7m FAIL [27m[22m[39m tests/bookings.test.ts[2m > [22mPOST /api/events/:eventId/bookings[2m > [22mreturns 201 for user A and 409 for user B when only 1 seat exists
[31m[1mAssertionError[22m: expected 500 to be 201 // Object.is equality[39m

[32m- Expected[39m
[31m+ Received[39m

[32m- 201[39m
[31m+ 500[39m

[36m [2m笶ｯ[22m tests/bookings.test.ts:[2m35:25[22m[39m
    [90m 33| [39m      [33m.[39m[34msend[39m({ userId[33m:[39m [34m1[39m })[33m;[39m
    [90m 34| [39m
    [90m 35| [39m    [34mexpect[39m(resA[33m.[39mstatus)[33m.[39m[34mtoBe[39m([34m201[39m)[33m;[39m
    [90m   | [39m                        [31m^[39m
    [90m 36| [39m
    [90m 37| [39m    [35mconst[39m resB [33m=[39m [35mawait[39m [34mrequest[39m(app)

[31m[2m竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ竡ｯ[1/1]竡ｯ[22m[39m

[2m Test Files [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[31m1 failed[39m[22m[2m | [22m[1m[32m1 passed[39m[22m[90m (2)[39m
[2m   Start at [22m 12:15:13
[2m   Duration [22m 6.66s[2m (transform 150ms, setup 9.69s, collect 1.51s, tests 285ms, environment 0ms, prepare 430ms)[22m

npm error Lifecycle script `test` failed with error:
npm error code 1
npm error path c:\Users\srava\dev\incubyte-booking\server
npm error workspace server@1.0.0
npm error location c:\Users\srava\dev\incubyte-booking\server
npm error command failed
npm error command C:\WINDOWS\system32\cmd.exe /d /s /c vitest run

The route is wired up but tx.booking.create throws a foreign key violation because userId: 1 doesn't exist in the User table. The test sends raw user IDs without creating users first. I need to fix the test's beforeEach to seed the two users, and also fix the beforeEach cleanup order (bookings before users).

Seed the two users that the booking foreign key requires.

bookings.test.ts
+8
-0

Undo
Final run to confirm both assertions pass green.

shell

Completed
npm run test --workspace=server 2>&1

> server@1.0.0 test
> vitest run

[33mThe CJS build of Vite's Node API is deprecated. See https://vite.dev/guide/troubleshooting.html#vite-cjs-node-api-deprecated for more details.[39m
[1m[7m[36m RUN [39m[27m[22m [36mv2.1.9 [39m[90mc:/Users/srava/dev/incubyte-booking/server[39m

Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
Prisma schema loaded from prisma\schema.prisma
Datasource "db": SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db"
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 59ms
Running generate... (Use --skip-generate to skip the generators)
The SQLite database "test.db" at "file:c:\Users\srava\dev\incubyte-booking\server\prisma\test.db" was successfully reset.

Your database is now in sync with your Prisma schema. Done in 44ms
Running generate... (Use --skip-generate to skip the generators)
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[GRunning generate... - Prisma Client
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 166ms
[2K[1A[2K[Gâ Generated Prisma Client (v5.22.0) to .\..\node_modules\@prisma\client in 199ms
 [32mâ[39m tests/health.test.ts [2m([22m[2m1 test[22m[2m)[22m[90m 67[2mms[22m[39m
 [32mâ[39m tests/bookings.test.ts [2m([22m[2m1 test[22m[2m)[22m[90m 213[2mms[22m[39m
[2m Test Files [22m [1m[32m2 passed[39m[22m[90m (2)[39m
[2m      Tests [22m [1m[32m2 passed[39m[22m[90m (2)[39m
[2m   Start at [22m 12:15:44
[2m   Duration [22m 6.41s[2m (transform 139ms, setup 9.08s, collect 1.59s, tests 280ms, environment 1ms, prepare 579ms)[22m

All green. Here's the full TDD trail:

Red → Red (right reason) → Green

Run	Result	Reason
1	❌ suite failed	../src/lib/prisma didn't exist (loader error)
2	❌ test failed	expected 404 to be 201 — route didn't exist yet ✅ right reason
3	❌ test failed	expected 500 to be 201 — FK violation, users not seeded
4	✅ 2 passed	Both assertions pass
The intermediate FK failure was a test-data gap (missing user rows), not an implementation bug — fixed by seeding users in beforeEach, which is still test code.

What was written:

— the test (written first)

— Prisma singleton (3 lines)

— route with $transaction that checks seatsLeft > 0 before decrementing

— one app.use line to mount the router


