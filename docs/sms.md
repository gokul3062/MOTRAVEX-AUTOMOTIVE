# Sign-in codes by SMS

Customers sign in at `/account`. There's no password. First they type their mobile number and press **Continue**. Then they prove it's theirs:

- **With a six-digit code by SMS.** This is paid and needs the settings below. The phone usually fills the code in by itself.
- **With any reference we gave them** (MXB-… or MXE-…). This is free and is what the second screen asks for until SMS is set up. On the code screen it stays available as "Use a reference instead". A wrong reference gets the same answer whether or not it exists, and tries are limited (10 per 15 minutes per internet address, 10 an hour per number).

**Continue with Google** also appears once it's set up. See `docs/google.md`.

Which second screen appears:

- **Live site without SMS settings:** the reference.
- **While developing without SMS settings:** the code, printed in the terminal that runs `npm run dev`.
- **With SMS settings:** the code, by text message.

## Connecting MSG91

Indian rules require every business SMS to come from a registered sender and an approved template (DLT). That takes a few days.

1. Register the business on a DLT portal, such as Jio or Vodafone Idea. Register a sender ID such as `MOTRVX`, and a template such as:
   `{#var#} is your MOTRAVEX sign-in code. It works for 10 minutes. Don't share it with anyone.`
2. Create an account at msg91.com and add the DLT details.
3. In MSG91, add the same template with the variable named `code`. Note its template ID.
4. Add `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID` to `.env.local`, and to Vercel's settings once the site is live.
5. Sign in on the site with your own number to check that the text arrives.

## Rules the code keeps

- A code works for 10 minutes and only once. Only a keyed hash of it is stored.
- Five wrong tries use the code up.
- A new code can be sent after 30 seconds. Each number gets at most 5 codes an hour, and each internet address at most 10.
- Signing in lasts 60 days on that device. Signing out ends it at once.
- Signing in shows everything made with that number, including requests made before the account existed. A number seen for the first time gets a customer record with no name. Their first request, or the details form on `/account`, fills the name in.
