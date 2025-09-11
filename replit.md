# AgroChain - Blockchain Farm-to-Consumer Traceability Platform

## Overview

AgroChain is a full-stack blockchain-based farm-to-consumer traceability platform that enables farmers to register produce lots, buyers to participate in bidding, and consumers to trace products from farm to table. The application features dual portals (Consumer Portal and Ops Console) with real-time tracking, AI analytics, and QR code-based product tracing capabilities.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React with Vite for development server and build tooling
- **TypeScript**: Strongly typed throughout with shared schema validation
- **UI Framework**: Radix UI primitives with Tailwind CSS for styling
- **Component Library**: Custom shadcn/ui components with consistent design system
- **State Management**: TanStack Query for server state and custom React context for auth
- **Routing**: Wouter for client-side routing
- **Theming**: Multi-theme support (light, dark, minimal) with CSS custom properties

### Dual Portal Design
The application implements two distinct user experiences:
- **Consumer Portal**: Public-facing interface for product tracing and marketplace browsing
- **Ops Console**: Business dashboard for farmers, buyers, and administrators
- **Portal Switching**: Runtime portal selection with shared authentication and data layer

### Backend Architecture
- **Runtime**: Node.js with Express.js framework
- **Language**: TypeScript with ES modules
- **Authentication**: Passport.js with local strategy and session-based auth
- **Session Storage**: Express-session with configurable store (memory for development)
- **Real-time Communication**: WebSocket integration for live updates
- **API Design**: RESTful endpoints with consistent error handling

### Database and ORM
- **Database**: PostgreSQL (configured for production)
- **ORM**: Drizzle ORM for type-safe database operations
- **Schema Management**: Shared schema definitions between client and server
- **Migrations**: Drizzle Kit for database migration management
- **Validation**: Zod schemas for runtime type validation

### Data Models
Key entities include:
- **Users**: Multi-role system (farmer, buyer, admin) with authentication
- **Produce Lots**: Product registration with quality reports and blockchain integration
- **Bids**: Auction system for produce trading
- **Deliveries**: GPS-enabled real-time tracking of shipments
- **Chat Messages**: Communication system between trading parties
- **Farm Analytics**: AI-powered insights and recommendations

### Real-time Features
- **WebSocket Server**: Custom WebSocket implementation for live updates
- **Location Tracking**: Real-time GPS coordinates for delivery tracking
- **Live Bidding**: Real-time bid updates and notifications
- **Chat System**: Instant messaging between farmers and buyers

### Authentication and Authorization
- **Strategy**: Session-based authentication with Passport.js
- **Password Security**: Scrypt-based password hashing with salt
- **Route Protection**: Middleware-based authentication checks
- **Role-based Access**: User roles determine feature access

### Development Tooling
- **Build System**: Vite for frontend, esbuild for backend production builds
- **Type Checking**: TypeScript compiler for static analysis
- **CSS Processing**: PostCSS with Tailwind CSS and Autoprefixer
- **Development Server**: Vite dev server with HMR and proxy configuration

### Performance Optimizations
- **Code Splitting**: Dynamic imports for portal-specific code
- **CSS Optimization**: Critical CSS extraction and lazy loading
- **Bundle Analysis**: Optimized build outputs for production
- **Caching Strategy**: Query client configuration for data caching

## External Dependencies

### Database Services
- **PostgreSQL**: Primary database for production (configured via DATABASE_URL)
- **Neon Database**: Serverless PostgreSQL provider integration

### Blockchain Integration
- **Planned**: Ethereum/Hyperledger Fabric for produce lot verification
- **IPFS**: Planned for decentralized storage of quality reports and metadata

### Development Services
- **Replit Integration**: Development environment with runtime error handling
- **Vite Plugins**: Replit-specific plugins for development experience

### UI and Styling
- **Radix UI**: Comprehensive component primitives for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide React**: Icon library for consistent iconography
- **Class Variance Authority**: Component variant management

### Form Handling and Validation
- **React Hook Form**: Form state management and validation
- **Zod**: Schema validation and type inference
- **@hookform/resolvers**: Integration between React Hook Form and Zod

### Real-time and Communication
- **WebSocket API**: Native WebSocket implementation
- **TanStack Query**: Server state management and caching

### Development Tools
- **TypeScript**: Static type checking
- **ESLint/Prettier**: Code formatting and linting (implied by structure)
- **PostCSS**: CSS processing and optimization