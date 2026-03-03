# Environment Variables Required

## Frontend (.env)
These are used by the Vite/React frontend:

```env
VITE_SUPABASE_URL=https://your-project-id.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your_anon_key_here
VITE_SUPABASE_PROJECT_ID=your_project_id
```

## Backend (Supabase Edge Functions Secrets)
These must be configured in Supabase Dashboard → Settings → Edge Functions → Secrets:

### Required for M-Pesa Integration
```env
MPESA_CONSUMER_KEY=your_mpesa_consumer_key
MPESA_CONSUMER_SECRET=your_mpesa_consumer_secret
MPESA_PASSKEY=your_mpesa_passkey
MPESA_SHORTCODE=your_mpesa_shortcode (e.g., 174379 for sandbox)
```

### Required for Pesapal Integration
```env
PESAPAL_CONSUMER_KEY=your_pesapal_consumer_key
PESAPAL_CONSUMER_SECRET=your_pesapal_consumer_secret
PESAPAL_ENV=sandbox  # or 'live' for production
```

### Required for Email Notifications
```env
RESEND_API_KEY=your_resend_api_key
```

### Supabase (Auto-configured)
These are typically auto-configured by Supabase:
```env
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
SUPABASE_DB_URL=postgresql://...
SUPABASE_PUBLISHABLE_KEY=your_anon_key
```

## Google OAuth (Supabase Dashboard)
Configure in Supabase Dashboard → Authentication → Providers → Google:
- Google Client ID
- Google Client Secret

## Summary Table

| Variable | Where to Set | Required For |
|----------|--------------|--------------|
| `VITE_SUPABASE_URL` | .env file | Frontend Supabase connection |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | .env file | Frontend Supabase connection |
| `MPESA_CONSUMER_KEY` | Supabase Secrets | M-Pesa STK Push |
| `MPESA_CONSUMER_SECRET` | Supabase Secrets | M-Pesa STK Push |
| `MPESA_PASSKEY` | Supabase Secrets | M-Pesa STK Push |
| `MPESA_SHORTCODE` | Supabase Secrets | M-Pesa STK Push |
| `PESAPAL_CONSUMER_KEY` | Supabase Secrets | Pesapal payments |
| `PESAPAL_CONSUMER_SECRET` | Supabase Secrets | Pesapal payments |
| `PESAPAL_ENV` | Supabase Secrets | Pesapal (sandbox/live) |
| `RESEND_API_KEY` | Supabase Secrets | Email notifications |
| `SUPABASE_URL` | Supabase (auto) | Edge functions |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase (auto) | Edge functions admin access |
