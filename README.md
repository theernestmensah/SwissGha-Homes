# SwissGha Homes Booking MVP

A mobile-first hotel booking MVP built with HTML, CSS, Bootstrap 5, vanilla JavaScript, Lucide icons, and Convex backend functions.

Brand slogan: "Your best experience guaranteed."

## Pages

- `index.html` - homepage with booking search, featured rooms, facilities, gallery, and contact CTA
- `rooms.html` - active room listing
- `room-details.html` - room gallery, amenities, room-specific availability check
- `availability.html` - date-based room availability results
- `booking.html` - guest booking form and 30% deposit calculation
- `payment.html` - Paystack deposit payment with backend verification
- `confirmation.html` - confirmed booking summary and WhatsApp contact
- `contact.html` - contact details, form, and Google Maps embed
- `admin/` - login, dashboard, rooms, bookings, and blocked dates

## Local Preview

The frontend works immediately with localStorage seed data, even before Convex is connected.

```bash
npx http-server . -p 5173
```

Then open:

```text
http://localhost:5173
```

Admin login:

```text
admin/login.html
```

The admin area uses Clerk. Sign in with an allowed Clerk account.

## Convex Setup

Install dependencies:

```bash
npm install
```

Start Convex:

```bash
npm run dev:convex
```

Seed sample room types:

```bash
npm run seed:rooms
```

Copy your Convex deployment URL into `assets/js/main.js`:

```js
const CONFIG = {
  convexUrl: "https://your-project.convex.cloud",
};
```

When `convexUrl` is empty, the frontend uses local MVP data. When `convexUrl` is set, it tries Convex first and falls back to local data if a request fails.

Live production Convex URL:

```text
https://accurate-guineapig-936.convex.cloud
```

Production dashboard:

```text
https://dashboard.convex.dev/t/ernest-abel-nanabanyin-mensah/swissgha-homes-a65f4/accurate-guineapig-936
```

## Clerk Admin Auth

The admin pages load Clerk from the JavaScript CDN and use Clerk SignIn/UserButton components. Convex admin functions validate Clerk JWTs through `convex/auth.config.ts`.

Current Clerk issuer:

```text
https://relaxing-ocelot-87.clerk.accounts.dev
```

Convex environment variables:

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://relaxing-ocelot-87.clerk.accounts.dev
npx convex env set ADMIN_EMAILS "admin@example.com,manager@example.com"
```

For production, replace the Clerk test publishable key in the admin HTML files with a live Clerk publishable key and set the matching live issuer domain. In Clerk Dashboard, activate the Convex integration/JWT template named `convex`; the admin frontend requests that token before calling protected Convex functions.

## Paystack Payments

The function `initializePaystackPayment(booking)` is in `assets/js/payment.js`.

The frontend uses Paystack InlineJS v2 with the public key in `assets/js/main.js`. The backend verifies each payment through Convex before confirming the booking.

Convex environment variable:

```bash
npx convex env set PAYSTACK_SECRET_KEY your_rotated_paystack_secret_key
```

Keep the Paystack secret key only in Convex environment variables. Do not put it in frontend JavaScript, `.env.example`, or any committed file.

## Client Email System

The MVP includes transactional email hooks for:

- Booking received email after a guest submits the booking form
- Deposit confirmed email after payment status becomes `deposit_paid` or `fully_paid`
- Check-in reminder email scheduled for 8:00 AM Ghana time on the check-in date

The frontend localStorage version logs email activity for testing. The Convex version sends real emails when an email provider key is configured.

Default provider: Resend.

Convex environment variables:

```bash
npx convex env set EMAIL_PROVIDER resend
npx convex env set EMAIL_API_KEY your_email_provider_api_key
npx convex env set EMAIL_FROM "SwissGha Homes <reservations@swissghahomes.com>"
```

Use a Resend key with sending-only access if possible. Do not put the real key in frontend JavaScript, `.env.example`, or any committed file.

Resend requires a verified sending domain before client emails can be sent reliably from `reservations@swissghahomes.com`. Without DNS access, the API key can be configured, but outbound client delivery may be rejected by Resend until the domain is verified.

Email backend file:

```text
convex/emails.ts
```

If you prefer SendGrid, Mailgun, or another provider, replace the provider block inside `sendEmail()` in `convex/emails.ts`.

## Contact Details

Hotel phone, email, WhatsApp, Facebook, and location are set in `assets/js/main.js`:

```js
hotelPhone: "233509394218",
hotelPhoneDisplay: "+233 (0) 302 984 829 / +233 (0) 303 400 645",
hotelWhatsAppDisplay: "+233 (0) 509 394 218",
hotelEmail: "reservations@swissghahomes.com",
hotelLocation: "Accra, Ghana",
facebookUrl: "https://web.facebook.com/swissgha.homes?ref=br_rs&_rdc=1&_rdr",
```

The contact page uses the real Google Maps embed in `contact.html`.

## Current Media Files

- `logo.png` - used in public and admin navigation
- `entrance.jpg` - used for the homepage and page hero background
- `conferencehall.jpg` - used in the retreats/conference teaser and gallery
- `liveband.jpg` - used in the gallery

When more pictures arrive, add them to the project folder and update the gallery or room image URLs in `assets/js/main.js`.

## Notes

- Guests only see room type availability, not exact room numbers.
- Availability overlap logic is:

```text
existing_check_in < requested_check_out
AND existing_check_out > requested_check_in
```

- Deposit is 30% of the total stay amount.
- Admin backend functions now require Clerk-backed Convex auth. Set `ADMIN_EMAILS` in Convex to restrict which signed-in Clerk users can manage rooms, bookings, and blocked dates.
