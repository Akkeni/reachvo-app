## 📋 Universal Principles (All Projects)

### Code Quality & Architecture
- **Simplicity First**: Prefer clear, simple implementations over premature optimizations.
- **Type Safety**: Mandate TypeScript for frontend; type-hint all Python functions.
- **Component-Driven**: UI must follow reusable components (buttons, inputs, cards).
- **API Contract**: All services must strictly adhere to defined interfaces (Zod/Pydantic).

### Development Process
1. **Analyze Changes**: Always summarize the diff first.
2. **Refactor if needed**: Clean up before implementing.
3. **Add Tests**: Ensure coverage for new logic.
4. **Document**: Update CLAUDE.md/README if architecture changes.

---

## 🎨 Reachvo Next.js Frontend

### Architecture Rules
- **Framework**: Next.js 14+ (App Router).
- **Styling**: TailwindCSS. Use utility classes; avoid custom CSS files.
- **State Management**: React Context for global state; local state for components.
- **Routing**: Next.js file-based routing.
- **Components**: Functional components with TypeScript.

### AI Agent Directives
1. **FrontendAgent**: Manages UI components, pages, and routing.
2. **Testing**: Ensure components are testable with Vitest/React Testing Library.
3. **Performance**: Lazy load heavy components. Optimize images.

---

## 🧠 Reachvo AI Service (FastAPI)

### Architecture Rules
- **Framework**: FastAPI.
- **Language**: Python 3.11+.
- **Data Validation**: Pydantic models for all request/response bodies.
- **Security**: Rate limiting, input sanitization, dependency injection.

### AI Agent Directives
1. **AIServiceAgent**: Manages NLP pipelines, LLM interactions, and embeddings.
2. **Scalability**: Use async endpoints for I/O bound operations.
3. **Testing**: Pytest for unit tests and integration tests.

---

## 🔌 Reachvo Chrome Extension

### Architecture Rules
- **Manifest V3**: Use service workers, not background pages.
- **Communication**: Message passing between content scripts and service worker.
- **Storage**: `chrome.storage.local` for persistent data.

### AI Agent Directives
1. **ExtensionAgent**: Manages extension lifecycle, message handling, and DOM manipulation.
2. **Performance**: Minimize DOM access. Run heavy logic in service worker.
3. **Security**: Validate all messages. Respect Content Security Policy (CSP).

---

## 🛠️ Implementation Workflow

### Step 1: Branching Strategy
```bash
# For new features
git checkout -b feat/feature-name

# For bug fixes
git checkout -b fix/bug-description
```

### Step 2: Development
1. Create/Edit files according to the specific project rules.
2. Run linters and formatters:
   - Frontend: `npm run lint`
   - Backend: `ruff check` or `flake8`
   - Extension: `npm run lint`

### Step 3: Testing
- Run unit tests:
  - Frontend: `npm run test`
  - Backend: `pytest`
  - Extension: `npm run test` (if available)

### Step 4: Review Preparation
1. Update this file if architecture changed.
2. Commit changes:
```bash
git add .
git commit -m "feat: descriptive message"
```

### Step 5: Pull Request
1. Create PR to `main` branch.
2. Ensure all CI checks pass.
