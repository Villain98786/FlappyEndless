# Overview

This is a Flappy Bird game built as a single-page web application. The project combines a React frontend with an Express backend, though the game currently runs entirely client-side using HTML5 Canvas. The backend infrastructure is set up but minimal, ready for future enhancements like user authentication, multiplayer features, or cloud-based leaderboards.

The game features classic Flappy Bird mechanics with enemies, scoring, and local leaderboard persistence using browser localStorage.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework**: React 18 with TypeScript, bundled using Vite

**UI Component Library**: Radix UI primitives wrapped in custom shadcn/ui components, styled with Tailwind CSS

**State Management**: 
- Zustand for global game state (game phase: ready/playing/ended)
- Zustand for audio management (background music, sound effects, mute state)
- React hooks for local component state

**Game Rendering**: HTML5 Canvas API for manual 2D rendering
- Game loop implemented directly in the FlappyBird component
- No game engine - pure canvas drawing operations
- LocalStorage for persistent leaderboard data

**Styling System**: 
- Tailwind CSS for utility-first styling
- CSS custom properties for theming (light/dark mode support)
- Inter font via @fontsource

**3D Capabilities** (installed but unused): 
- React Three Fiber (@react-three/fiber)
- React Three Drei (@react-three/drei)
- React Three Postprocessing
- GLSL shader support via vite-plugin-glsl

The game is designed to run entirely in the browser with no backend dependency for core gameplay.

## Backend Architecture

**Server Framework**: Express.js with TypeScript

**Development Setup**:
- tsx for development server with hot reload
- esbuild for production builds
- Vite middleware integrated for serving frontend in development

**Storage Abstraction**: 
- `IStorage` interface defines CRUD operations
- `MemStorage` provides in-memory implementation
- Ready to swap for database-backed storage (Drizzle schema already defined)

**Routing Pattern**: 
- All API routes prefixed with `/api`
- Routes registered in `server/routes.ts`
- Currently no routes implemented - placeholder for future features

**Static File Serving**:
- Development: Vite dev server with HMR
- Production: Compiled static assets from `dist/public`

## Data Storage

**Database ORM**: Drizzle ORM configured for PostgreSQL

**Schema** (`shared/schema.ts`):
- `users` table with id, username, password
- Zod schemas for validation (`insertUserSchema`)
- TypeScript types generated from schema

**Database Provider**: Neon serverless PostgreSQL (@neondatabase/serverless)

**Current State**: Database infrastructure ready but not actively used. Game data stored in browser localStorage. The user authentication system is prepared for future implementation.

## External Dependencies

**Database**: 
- Neon Serverless Postgres (configured but not actively used)
- Connection via `DATABASE_URL` environment variable
- Drizzle Kit for migrations

**Frontend Libraries**:
- TanStack Query for async state management (configured but minimal usage)
- Radix UI for accessible component primitives
- date-fns for date formatting
- cmdk for command palette components

**Build Tools**:
- Vite for frontend bundling and dev server
- esbuild for backend bundling
- PostCSS with Tailwind CSS and Autoprefixer

**Type Safety**:
- TypeScript throughout
- Shared types between frontend/backend via `shared/` directory

**Potential Enhancements**: The 3D libraries (Three.js ecosystem) are installed but not used, suggesting planned features like 3D graphics, particle effects, or enhanced visual effects.