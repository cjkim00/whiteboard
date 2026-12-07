# Testing

Add or update unit tests for all new code and behavior changes. Include regression tests when fixing bugs. Run `npm test` before completing a change.

The unit suite uses Node's built-in test runner and TypeScript type stripping. Use Node 22.18 or newer.

# Component props

Define a named `<ComponentName>Props` interface for every new React component that accepts props. Take a single `props: <ComponentName>Props` parameter and destructure it inside the function body when needed.
