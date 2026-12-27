# Dolphin Aquarium starter

A Next.js App Router starter for the Dolphin Aquarium storefront, using a premium black-and-gold visual direction.

## Requirements

- Node.js 20.9 or later
- npm

## Run locally

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## WhatsApp ordering

Copy `.env.example` to `.env.local` and set:

```env
NEXT_PUBLIC_WHATSAPP_NUMBER=919876543210
```

Use your own business WhatsApp number in international format, digits only. Restart the dev server after changing environment variables.

## Current starter scope

- Responsive storefront homepage
- Sample fish and product cards
- Category filtering
- In-browser cart
- WhatsApp order message handoff
- Placeholder Owner Portal link

## Next build phase

The sample products are currently hardcoded in `app/page.tsx`. The cart is local browser state and orders are not saved. Next, connect Supabase for:
1. Product and fish catalogue data
2. Image storage
3. Owner authentication and role-protected admin pages
4. Product create, edit, delete and stock updates
5. Order records and order management

Before launch, add server-side validation, Supabase Row Level Security policies, owner-only authorization and real business contact details. Do not put a Supabase service-role key in browser code.
