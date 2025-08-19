# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a React-based landing page for GUMP FILMES, a video production company specializing in AI-enhanced audiovisual content. The application features a dynamic hero section with video backgrounds, project portfolio showcase, budget request forms, and an administrative panel for content management.

**Key Technologies:**
- **Frontend**: React 19.1.1 + Vite + TypeScript
- **Styling**: TailwindCSS + shadcn/ui components
- **Backend**: Supabase (PostgreSQL + Storage + Auth)
- **Animations**: GSAP
- **Forms**: React Hook Form + Zod validation
- **Routing**: React Router DOM

## Development Commands

### Essential Commands
```bash
# Start development server (port 8080)
pnpm dev

# Build for production
pnpm build

# Build for development (with sourcemaps)
pnpm build:dev

# Preview production build
pnpm preview

# Run tests
pnpm test

# Run tests in watch mode
pnpm test:watch

# Lint code
pnpm lint

# Fix lint issues
pnpm lint:fix

# Format code
pnpm format
```

### Package Manager
- **Uses pnpm exclusively** - enforced by `preinstall` script
- Multiple lockfiles present (pnpm-lock.yaml, package-lock.json, bun.lockb) but pnpm is primary

## Architecture Overview

### Core Structure
```
src/
├── components/          # Reusable UI components
│   ├── ui/             # shadcn/ui components (40+ components)
│   ├── sections/       # Page sections (Hero, Portfolio, etc.)
│   ├── forms/          # Form components
│   ├── modals/         # Modal dialogs
│   ├── admin/          # Administrative interface
│   └── debug/          # Development debugging tools
├── hooks/              # Custom React hooks
├── lib/                # Utilities and configuration
├── services/           # API services and business logic
├── types/              # TypeScript type definitions
├── data/               # Static data and mocks
└── pages/              # Route components
```

### Key Components

#### Dynamic Hero System
- **HeroSection**: Main hero component with video/image background
- **HeroSettingsManager**: Admin interface for hero customization
- **HeroDebug**: Development debugging component
- Uses Supabase `site_settings` table for dynamic content management
- Supports video backgrounds with automatic fallbacks

#### Project Management
- **ProjectCard**: Portfolio project display
- **ProjectDetailModal**: Detailed project view
- **ProjectUpload**: Admin interface for project uploads
- Uses Supabase `projects` and `project_assets` tables

#### Supabase Integration
- **Database**: Projects, site settings, categories, project assets
- **Storage**: Organized by project slug (`{project-slug}/{type}/{filename}`)
- **Bucket**: `projects` with public read access
- Custom hooks: `useProjects`, `useSiteSettings`, `useBudgetRequests`

### Styling System
- **TailwindCSS** with custom theme extensions
- **CSS Variables** for dynamic theming
- **Custom Fonts**: Inter, Quantico, Red Hat Display
- **Custom Animations**: fade-in, fade-in-up, bounce-slow, accordion animations
- **shadcn/ui** component library for consistent UI patterns

### Form Handling
- **React Hook Form** + **Zod** for validation
- **BudgetRequestForm**: Client inquiry form with Supabase integration
- **OrcamentoModal**: Budget request modal with form validation

## Environment Setup

### Required Environment Variables
```bash
# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your_anon_key_here
```

### Supabase Setup
1. Create Supabase project
2. Run SQL migrations (see `docs/supabase-setup.md`)
3. Configure storage bucket named `projects`
4. Set up Row Level Security policies for public read access

## Development Patterns

### Component Organization
- **UI components**: Located in `src/components/ui/` (shadcn/ui)
- **Business components**: Feature-specific components in relevant folders
- **Pages**: Route components in `src/pages/`
- **Services**: API and business logic in `src/services/`

### State Management
- **Local state**: React hooks (useState, useReducer)
- **Server state**: Custom hooks with Supabase integration
- **Forms**: React Hook Form with Zod validation

### Routing
- **React Router DOM v6** with nested routes
- **Layout component**: Shared layout with Outlet
- **404 handling**: NotFound component for unmatched routes

### Testing
- **Vitest** with **Happy DOM** environment
- **@testing-library/react** for component testing
- Test files: `tests/` directory

## Key Features Implementation

### Dynamic Hero Section
The hero section loads content dynamically from Supabase `site_settings` table:
- Video background with fallback to images
- Dynamic title, subtitle, and button text
- Admin panel for real-time content updates
- Automatic error handling with graceful fallbacks

### Project Portfolio
- Projects loaded from Supabase with filtering and pagination
- Support for multiple asset types (videos, frames, thumbnails)
- Modal-based detailed project viewing
- Admin interface for project management

### Budget Request System
- Form-based client inquiries
- Supabase storage for submissions
- Email notifications (configurable)
- Admin interface for request management

## File Conventions

### TypeScript
- Strict TypeScript configuration (`tsconfig.json`)
- Database types generated from Supabase (`src/types/database.ts`)
- Custom types in `src/types/index.ts`

### Import Aliases
```typescript
// Configured in vite.config.ts and components.json
@/components  -> src/components
@/hooks      -> src/hooks
@/lib        -> src/lib
@/types      -> src/types
@/services   -> src/services
@/data       -> src/data
```

### CSS Organization
- **Tailwind directives**: `src/main.css`
- **Component styles**: Inline with Tailwind classes
- **Global animations**: Defined in `tailwind.config.ts`

## Documentation

Comprehensive documentation available in `docs/`:
- `hero-system-summary.md`: Complete hero system implementation guide
- `supabase-setup.md`: Database and storage configuration
- `budget-system.md`: Budget request system details
- `hero-video-integration.md`: Video integration specifics
- `troubleshooting-hero-video.md`: Common issues and solutions

## Deployment Notes

- **Build output**: `dist/` directory
- **Assets**: Public assets in `public/` directory
- **Environment**: Vite-based build system with mode-specific configurations
- **Supabase**: Requires proper environment variables for production
- **Storage**: Public assets served from Supabase Storage

## Common Development Workflows

### Adding New Components
1. Create component in appropriate `src/components/` subdirectory
2. Follow existing patterns (props interface, export structure)
3. Use Tailwind for styling, shadcn/ui for base components
4. Add to relevant page/component imports

### Database Changes
1. Update Supabase schema via SQL editor
2. Regenerate types: `supabase gen types typescript`
3. Update `src/types/database.ts`
4. Update relevant services and hooks

### Adding New Routes
1. Create page component in `src/pages/`
2. Add route to `src/App.tsx` routes configuration
3. Update navigation components if needed

### Environment Variables
- All client-side vars must be prefixed with `VITE_`
- Required vars will throw errors on startup if missing
- Document new variables in this file and setup guides

## Documentation Strategy

### 📁 Structure
The project follows a structured documentation approach in the `docs/` folder:

```
docs/
├── architecture/           # ADRs (Architecture Decision Records)
├── features/              # Feature-specific documentation
├── improvements/          # Optimizations and enhancements
├── troubleshooting/       # Problem-solving guides
├── setup/                 # Configuration and deployment
└── api/                   # Technical API documentation
```

### 📋 Documentation Types

#### **CHANGELOG.md**
- Chronological record of all changes
- Follows [Keep a Changelog](https://keepachangelog.com/) format
- Essential for releases and team communication

#### **ADRs (Architecture Decision Records)**
- Document **why** technical decisions were made
- Include context, alternatives considered, and consequences
- Located in `docs/architecture/`
- Format: `adr-XXX-decision-title.md`

#### **Feature Documentation**
- Comprehensive guides for each major feature
- Include implementation details, usage examples, and troubleshooting
- Examples: `hero-system-summary.md`, `budget-system.md`

#### **Improvement Documentation**
- Track enhancements and optimizations
- Include before/after comparisons and technical details
- Examples: `modal-orcamento-improvements.md`, `datepicker-modernization.md`

### 🛠️ Documentation Process

#### **During Development**
1. Create ADR for significant architectural decisions
2. Document complex code with inline comments
3. Note any issues encountered for troubleshooting docs

#### **After Implementation**
1. Update `CHANGELOG.md` with changes
2. Create or update feature documentation
3. Document troubleshooting steps if issues were resolved
4. **IMPORTANT**: Always add documentation to `docs/` folder as requested

#### **Code Comments Standards**
```typescript
/**
 * Hook para gerenciar submissão de orçamentos
 * 
 * @example
 * ```tsx
 * const { submitRequest, submitting, error, success } = useSubmitBudgetRequest()
 * ```
 * 
 * @returns {Object} Estado e funções do formulário
 * @see {@link BudgetService} para operações de backend
 */
```

### 📊 Quality Standards

#### **Good Documentation Has:**
- ✅ Practical, working examples
- ✅ Context for decisions made
- ✅ Troubleshooting for common issues
- ✅ Clear versioning and updates
- ✅ Regular maintenance

#### **Avoid:**
- ❌ Generic documentation without context
- ❌ Examples that don't work
- ❌ Outdated information
- ❌ Excessive technical jargon without explanation

### 📝 Templates Available

Templates are provided in `docs/documentation-strategy.md` for:
- New feature documentation
- Troubleshooting guides
- Architecture Decision Records
- Improvement tracking

### 🔄 Maintenance

- Review documentation monthly
- Remove obsolete documentation
- Update examples and screenshots when UI changes
- Ensure all new features have corresponding documentation in `docs/`
- Toda coisa que você criar, documente e adicione na pasta docs