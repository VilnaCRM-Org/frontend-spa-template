# Sentry Patterns

## Capture Boundaries

- The `RouterProvider onError` route seam (route errors report once, there).
- API/service wrappers.
- Top-level app boundary.

## Context Rules

Allowed:

- Route name.
- Feature/module name.
- Error category.
- Non-sensitive status codes.

Avoid:

- Passwords and tokens.
- Full request bodies.
- User-entered form text.
- Authentication headers.
