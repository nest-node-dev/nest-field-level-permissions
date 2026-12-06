# nest-field-level-permissions

Granular role-based access control for NestJS with three levels of control, all driven by a
`permissions` table instead of hard-coded role checks:

- **Form level**: may this role touch a resource (employees, invoices, ...) at all?
- **Action level**: may it view, create, edit or delete? A client can read the same matrix from
  `GET /me/permissions` to show or hide buttons.
- **Field level**: which fields are removed from responses, and which fields may be written?

Built with NestJS 10, TypeORM (sql.js, no native build), Passport JWT, class-validator and Swagger.

## Setup

```bash
npm install            # first step, installs all dependencies
cp .env.example .env   # then adjust values (Windows: copy .env.example .env)
npm run start:dev
```

- API: http://localhost:3000
- Swagger UI: http://localhost:3000/docs (use "Authorize" with the token from `/auth/login`)
- Database: `./data/app.sqlite`, created and seeded on first start (the folder is git-ignored)

Other scripts: `npm run build`, `npm start`, `npm run start:prod`, `npm test`.

### Environment

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default 3000 |
| `JWT_SECRET` | Signing key for access tokens (required) |
| `JWT_EXPIRES_IN` | Token lifetime, default `1h` |
| `DATABASE_PATH` | sql.js file, default `./data/app.sqlite` |
| `PERMISSION_CACHE_TTL_SECONDS` | In-memory permission cache lifetime, `0` disables it |
| `SEED_ADMIN_PASSWORD`, `SEED_HR_PASSWORD`, `SEED_FINANCE_PASSWORD`, `SEED_VIEWER_PASSWORD` | Passwords of the demo users (required on first start) |

Demo users are named `admin`, `hr`, `finance` and `viewer`, one per role.

## Seeded permission matrix

Forms and their fields:

- `employees`: `name`, `email`, `salary`, `ssn`, `department`
- `invoices`: `number`, `customer`, `amount`, `status`, `internalNotes`
- `permissions`: the admin API itself, only usable by `admin`

**Employees**

| Role | View | Create | Edit | Delete | Hidden in responses | Writable fields |
| --- | :-: | :-: | :-: | :-: | --- | --- |
| admin | yes | yes | yes | yes | none | all |
| hr | yes | yes | yes | no | none | `name`, `email`, `ssn`, `department` |
| finance | yes | no | yes | no | `ssn` | `salary` |
| viewer | yes | no | no | no | `salary`, `ssn` | none |

**Invoices**

| Role | View | Create | Edit | Delete | Hidden in responses | Writable fields |
| --- | :-: | :-: | :-: | :-: | --- | --- |
| admin | yes | yes | yes | yes | none | all |
| hr | no | no | no | no | (no access) | none |
| finance | yes | yes | yes | no | none | all |
| viewer | yes | no | no | no | `internalNotes` | none |

A missing row in the table means no access. Seeding only inserts rows that do not exist yet, so
changes made through the admin API survive restarts.

## Try it

```bash
BASE=http://localhost:3000

login() {
  curl -s -X POST $BASE/auth/login -H 'Content-Type: application/json' \
    -d "{\"username\":\"$1\",\"password\":\"$2\"}" \
    | node -pe "JSON.parse(require('fs').readFileSync(0,'utf8')).accessToken"
}

HR=$(login hr change-me-hr)
FIN=$(login finance change-me-finance)
VIEWER=$(login viewer change-me-viewer)
ADMIN=$(login admin change-me-admin)
```

Use the passwords you put in `.env`.

**Hidden fields differ per role**

```bash
curl -s $BASE/employees/1 -H "Authorization: Bearer $HR"
# {"id":1,"name":"Alice Moreno","email":"...","salary":98000,"ssn":"900-00-0001","department":"Engineering",...}

curl -s $BASE/employees/1 -H "Authorization: Bearer $FIN"
# same record without "ssn"

curl -s $BASE/employees/1 -H "Authorization: Bearer $VIEWER"
# same record without "salary" and "ssn"

curl -s $BASE/invoices -H "Authorization: Bearer $VIEWER"
# invoices without "internalNotes"
```

**Form level: 403 when the role has no access**

```bash
curl -s -i $BASE/invoices -H "Authorization: Bearer $HR"
# HTTP/1.1 403 Forbidden
# {"message":"Role 'hr' may not view invoices","error":"Forbidden","statusCode":403}
```

**Action level: 403 when the action is not granted**

```bash
curl -s -X DELETE $BASE/employees/1 -H "Authorization: Bearer $FIN"
# {"message":"Role 'finance' may not delete employees","error":"Forbidden","statusCode":403}
```

**Field level: writes to forbidden fields are rejected with the field names**

```bash
curl -s -X PATCH $BASE/employees/1 -H "Authorization: Bearer $HR" \
  -H 'Content-Type: application/json' -d '{"department":"Platform","salary":120000}'
# {"statusCode":403,"error":"Forbidden","message":"Role may not write field(s): salary","fields":["salary"]}

curl -s -X PATCH $BASE/employees/1 -H "Authorization: Bearer $FIN" \
  -H 'Content-Type: application/json' -d '{"salary":105000}'
# updated record, returned without "ssn"
```

**Permission matrix for the logged-in user**

```bash
curl -s $BASE/me/permissions -H "Authorization: Bearer $VIEWER"
```

```json
{
  "user": { "id": 4, "username": "viewer", "role": "viewer" },
  "forms": {
    "employees": {
      "actions": { "view": true, "create": false, "edit": false, "delete": false },
      "visibleFields": ["name", "email", "department"],
      "writableFields": []
    },
    "invoices": { "actions": { "view": true, "...": "..." }, "visibleFields": ["number", "customer", "amount", "status"], "writableFields": [] },
    "permissions": { "actions": { "view": false, "create": false, "edit": false, "delete": false }, "visibleFields": [], "writableFields": [] }
  }
}
```

**Managing permissions (admin only)**

```bash
curl -s $BASE/admin/forms -H "Authorization: Bearer $ADMIN"
curl -s "$BASE/admin/permissions?role=hr" -H "Authorization: Bearer $ADMIN"

# Let HR see invoices, hiding the internal notes. PUT replaces the whole row.
curl -s -X PUT $BASE/admin/permissions -H "Authorization: Bearer $ADMIN" \
  -H 'Content-Type: application/json' \
  -d '{"role":"hr","form":"invoices","canView":true,"hiddenFields":["internalNotes"]}'

# Remove a row by the id shown in the list above
curl -s -X DELETE $BASE/admin/permissions/6 -H "Authorization: Bearer $ADMIN"
```

The change is effective immediately: the admin service clears the permission cache after every
write.

## Admin endpoints

| Method | Path | Action on `permissions` form |
| --- | --- | --- |
| GET | `/admin/roles` | view |
| GET | `/admin/forms` | view |
| GET | `/admin/permissions?role=` | view |
| PUT | `/admin/permissions` | edit |
| DELETE | `/admin/permissions/:id` | delete |

`allowedFields` and `hiddenFields` are validated against the form's field list, so a typo returns
400 instead of silently granting or hiding nothing.

## Architecture

```
request
  -> JwtAuthGuard           authenticates, sets request.user { id, username, role }
  -> PermissionsGuard       reads @Form + @Action, loads the role's permission for that form,
                            403 if the action is not allowed, stores it on request.permission
  -> WritableFieldsInterceptor   create/edit only: 403 listing body fields the role cannot write
  -> ValidationPipe         whitelist + forbidNonWhitelisted + DTO validation
  -> controller / service
  -> FieldSerializerInterceptor  strips hidden fields from the response
```

`@Secured()` bundles the guards and interceptors, so a protected controller only needs:

```ts
@Secured()
@Form('employees')
@Controller('employees')
export class EmployeesController {
  @Get()
  @Action('view')
  findAll() { ... }

  @Patch(':id')
  @Action('edit')
  update(...) { ... }
}
```

### Data model

| Table | Columns |
| --- | --- |
| `roles` | `name`, `description` |
| `forms` | `key`, `label`, `fields` (JSON array of every field of the form) |
| `permissions` | `roleId`, `formId` (unique pair), `canView`, `canCreate`, `canEdit`, `canDelete`, `allowedFields` (JSON array or null), `hiddenFields` (JSON array) |
| `users` | `username`, `passwordHash`, `roleId` |

### Field rules

- `hiddenFields`: removed from every response of that form, including the response of a create or
  update.
- `allowedFields`: fields the role may write. `null` means every visible field. Fields that are
  hidden are never writable, even if listed here.
- Writable fields only matter when the role has `canCreate` or `canEdit`.
- Keys that are not part of the form at all are not treated as permission problems; the global
  `ValidationPipe` rejects them with 400.

### Code map

| Path | Role |
| --- | --- |
| `src/permissions/decorators` | `@Form`, `@Action`, `@Secured` |
| `src/permissions/permissions.guard.ts` | form/action check against the table |
| `src/permissions/permissions.service.ts` | loads and caches the resolved matrix per role |
| `src/permissions/resolve-permission.ts` | turns a row plus the form definition into visible/hidden/writable fields |
| `src/permissions/field-filter.ts` | pure helpers: `stripFields`, `findForbiddenFields` |
| `src/permissions/field-serializer.interceptor.ts` | response filtering |
| `src/permissions/writable-fields.interceptor.ts` | request field check |
| `src/permissions/me-permissions.controller.ts` | `GET /me/permissions` |
| `src/permissions/admin-permissions.*` | permission management API |
| `src/seed` | roles, forms, permissions, demo users and sample data |
| `src/employees`, `src/invoices` | demo resources |

### Caching

`PermissionsService` caches the resolved permissions of a role in memory for
`PERMISSION_CACHE_TTL_SECONDS` (30 by default). Changes made through the admin API invalidate the
cache immediately. If you edit the database by other means, or run several instances, a change
takes up to one TTL to show up. The role is read from the JWT, so moving a user to another role
only takes effect after the user logs in again.

### Adding a new protected resource

1. Add a `FormEntity` entry (key and field list) in `src/seed/seed-data.ts`, plus default
   permission rows.
2. Create the controller with `@Secured()`, `@Form('<key>')` and an `@Action(...)` per handler.
3. Import `PermissionsModule` in the resource module.

## Limitations

- Field stripping and write checks look at top-level keys only. Nested relations returned from a
  handler are not filtered.
- `synchronize: true` and sql.js keep the demo dependency-free; use migrations and a server
  database for a real deployment.
- Roles are assigned to users directly (one role per user).

## Tests

```bash
npm test
```

Unit tests cover `PermissionsGuard` (allowed, denied, missing metadata, unauthenticated) and the
field handling: response stripping, forbidden-field detection and the write interceptor.
