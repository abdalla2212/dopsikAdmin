# Dopsik Admin Dashboard

Admin Dashboard for managing Dopsik website content.

## Tech Stack

- **Next.js 16** - React framework
- **TypeScript** - Type safety
- **Tailwind CSS** - Styling
- **Zustand** - State management
- **React Hook Form** - Form handling
- **Zod** - Schema validation
- **Axios** - HTTP client

## Project Structure

```
admin/
├── src/
│   ├── app/              # Next.js App Router
│   │   ├── login/        # Login page
│   │   ├── dashboard/    # Dashboard pages
│   │   └── layout.tsx    # Root layout
│   ├── components/       # React components
│   └── lib/              # Utilities and services
│       ├── api.ts        # API client configuration
│       ├── auth.ts       # Authentication service
│       ├── auth-store.ts # Auth state management
│       └── utils.ts      # Helper functions
├── public/               # Static assets
└── package.json
```

## Getting Started

### Prerequisites

- Node.js 18+ 
- Backend API running on `http://localhost:5000`

### Installation

1. Install dependencies:
```bash
npm install
```

2. Create `.env.local` file:
```bash
cp .env.example .env.local
```

3. Update `.env.local` with your API URL:
```
NEXT_PUBLIC_API_URL=http://localhost:5000
```

4. Run the development server:
```bash
npm run dev
```

The admin dashboard will be available at `http://localhost:3001`

## Features

- ✅ JWT Authentication
- ✅ Role-based access control
- ✅ Protected routes
- ✅ API integration with backend
- ✅ Responsive design

## Authentication

The admin dashboard uses JWT tokens for authentication. Tokens are stored in localStorage and automatically included in API requests.

### Login

Navigate to `/login` and use your admin credentials.

### Protected Routes

All dashboard routes are protected and require authentication. Unauthenticated users are redirected to `/login`.

## API Integration

The dashboard connects to the backend API at `NEXT_PUBLIC_API_URL`. Make sure:

1. Backend CORS is configured to allow requests from `http://localhost:3001`
2. Backend is running and accessible
3. API endpoints match the expected structure

## Development

### Adding New Pages

1. Create a new folder in `src/app/`
2. Add `page.tsx` for the page component
3. Add `layout.tsx` if you need a custom layout

### Adding API Calls

1. Use the `api` client from `@/lib/api`
2. Add service functions in `@/lib/` if needed
3. Use React Query for data fetching (optional)

## Deployment

### Environment Variables

Set the following environment variables in your deployment platform:

- `NEXT_PUBLIC_API_URL` - Backend API URL
- `ADMIN_URL` - Admin dashboard URL (for CORS)

### Build

```bash
npm run build
npm start
```

## Notes

- The admin dashboard runs on port 3001 by default (to avoid conflict with frontend on 3000)
- Make sure backend CORS allows requests from the admin dashboard URL
- Authentication state is persisted in localStorage
