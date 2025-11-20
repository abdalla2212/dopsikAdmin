# Admin Dashboard Structure

## 📁 Project Structure

```
admin/
├── src/
│   ├── app/                    # Next.js App Router
│   │   ├── dashboard/          # Dashboard pages
│   │   │   ├── layout.tsx      # Dashboard layout with auth protection
│   │   │   └── page.tsx        # Dashboard home page
│   │   ├── login/              # Authentication
│   │   │   └── page.tsx        # Login page
│   │   ├── layout.tsx          # Root layout
│   │   ├── page.tsx            # Home (redirects to /dashboard)
│   │   └── globals.css         # Global styles
│   ├── components/             # Reusable React components
│   └── lib/                    # Utilities and services
│       ├── api.ts              # Axios API client with interceptors
│       ├── auth.ts             # Authentication service
│       ├── auth-store.ts       # Zustand auth state management
│       └── utils.ts            # Helper functions (cn, etc.)
├── public/                     # Static assets
├── package.json
├── tsconfig.json
├── next.config.ts
└── README.md
```

## 🔑 Key Features

### Authentication
- JWT-based authentication
- Protected routes with automatic redirect
- Token stored in localStorage
- Auto token refresh on API calls

### API Integration
- Centralized API client (`src/lib/api.ts`)
- Automatic token injection
- Error handling (401 redirects to login)
- CORS configured in backend

### State Management
- Zustand for auth state
- Persistent auth state (localStorage)
- Type-safe with TypeScript

### Routing
- `/` → Redirects to `/dashboard`
- `/login` → Login page
- `/dashboard` → Protected dashboard (requires auth)

## 🚀 Getting Started

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Set up environment:**
   - Create `.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:5000`

3. **Run development server:**
   ```bash
   npm run dev
   ```
   - Admin dashboard runs on `http://localhost:3001`
   - Frontend runs on `http://localhost:3000`
   - Backend runs on `http://localhost:5000`

## 🔐 Authentication Flow

1. User visits `/dashboard` → Redirected to `/login` if not authenticated
2. User logs in → Token stored in localStorage + Zustand store
3. Token automatically added to all API requests
4. On 401 error → Auto logout and redirect to `/login`

## 📝 Next Steps

### Add More Pages
Create new folders in `src/app/`:
- `src/app/projects/` - Manage projects
- `src/app/blog/` - Manage blog posts
- `src/app/services/` - Manage services
- etc.

### Add Components
Create reusable components in `src/components/`:
- `Button.tsx`
- `Table.tsx`
- `Modal.tsx`
- `FormInput.tsx`
- etc.

### API Integration Example
```typescript
import api from '@/lib/api';

// GET request
const response = await api.get('/projects');
const projects = response.data;

// POST request
const newProject = await api.post('/projects', {
  title: 'New Project',
  description: '...'
});
```

## 🔒 Security Notes

- ✅ JWT tokens stored in localStorage
- ✅ Automatic token injection in API requests
- ✅ Protected routes with auth check
- ✅ CORS configured in backend
- ✅ 401 errors trigger auto-logout

## 📦 Dependencies

- **next** - React framework
- **react** - UI library
- **typescript** - Type safety
- **tailwindcss** - Styling
- **zustand** - State management
- **axios** - HTTP client
- **react-hook-form** - Form handling
- **zod** - Schema validation
- **@hookform/resolvers** - Form validation integration

