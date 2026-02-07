# Contributing to Aegis

Thank you for considering contributing. This document covers workflow, code style, and useful commands.

---

## Workflow

1. **Fork** the repository and clone your fork:
   ```bash
   git clone https://github.com/YOUR_USERNAME/Aegis.git
   cd Aegis
   ```

2. **Create a branch** from `main`:
   ```bash
   git checkout main
   git pull origin main
   git checkout -b feat/short-description
   ```
   Use a clear prefix: `feat/`, `fix/`, `docs/`, `chore/`, or `refactor/`.

3. **Make your changes** in the backend (or other parts of the repo). Ensure:
   - The app runs: `cd backend && pnpm start:dev`
   - The build passes: `pnpm build`
   - You run the formatter before committing (see below).

4. **Format and lint** (backend):
   ```bash
   cd backend
   pnpm format
   ```
   This uses [Biome](https://biomejs.dev/); do not commit with unrelated formatting changes.

5. **Commit** using [Conventional Commits](https://www.conventionalcommits.org/):
   - `feat(backend): add X`
   - `fix(auth): resolve Y`
   - `docs: update README`
   - `chore(deps): upgrade Z`
   Use the present tense and a short, clear description after the colon.

6. **Push** and open a **Pull Request** against `main`:
   - Describe what changed and why.
   - Link any related issues.
   - Keep the PR focused; prefer several small PRs over one large one.

---

## Code style

- **Formatting:** Use the project’s Biome config. Run `pnpm format` from `backend/` before committing.
- **Structure:** Follow existing patterns:
  - DTOs in each module’s `dtos/` folder.
  - Guards in `guards/`, decorators in `decorators/`, strategies in `strategies/`.
  - Schemas under `src/core/database/schemas/main/` (or `uptime/`).
- **Naming:** Prefer clear, consistent names; use the same conventions as the rest of the file (camelCase for variables/functions, PascalCase for classes/DTOs).
- **PRs:** Keep changes reviewable; split large features into logical commits or multiple PRs when it makes sense.

---

## Backend scripts (from `backend/`)

| Command | Description |
|--------|-------------|
| `pnpm start:dev` | Start API in watch mode |
| `pnpm build` | Production build |
| `pnpm start:prod` | Run production build |
| `pnpm format` | Lint and format with Biome |
| `pnpm db:generate:main` | Generate main DB migrations |
| `pnpm db:migrate:main` | Run main DB migrations |
| `pnpm db:push:main` | Push main schema (dev only) |
| `pnpm db:generate:uptime` | Generate uptime migrations |
| `pnpm db:migrate:uptime` | Run uptime migrations |
| `pnpm db:push:uptime` | Push uptime schema (dev only) |
| `pnpm db:studio` | Open Drizzle Studio |

---

## Questions

If something is unclear, open an issue so we can improve the docs or the project.
