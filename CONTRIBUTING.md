# Contributing to FoodieHub

Thank you for your interest in contributing! Here's how to get started.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/foodiehub.git`
3. Create a branch: `git checkout -b feat/your-feature-name`
4. Make your changes (see setup in README.md)
5. Run tests: `cd backend && npm test`
6. Commit using conventional commits (see below)
7. Push and open a Pull Request

## Commit Convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat:     new feature
fix:      bug fix
docs:     documentation only
style:    formatting (no logic change)
refactor: code refactor (no feature change)
test:     adding/updating tests
chore:    build scripts, deps updates
```

Examples:
```
feat: add restaurant search with full-text index
fix: prevent IDOR on order details endpoint
docs: update API endpoint table in README
```

## Code Style

- 2 space indentation
- `const`/`let` — no `var`
- Arrow functions preferred
- Async/await over raw Promises
- Always handle errors in controllers with `next(err)`

## Pull Request Checklist

- [ ] Code compiles / server starts without errors
- [ ] Tests pass (`npm test`)
- [ ] No hardcoded secrets or credentials
- [ ] Input is validated
- [ ] Error handling is in place
- [ ] README updated if needed

## Reporting Bugs

Open a GitHub Issue with:
- Steps to reproduce
- Expected vs actual behaviour
- Environment (Node version, OS)

## Contact

Kunal Gonge — kunal@example.com
