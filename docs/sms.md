# Sign-in codes by SMS

Customers sign in at `/account`. There's no password. There are two ways in:

- **Mobile number + any reference we gave them** (MXB-… or MXE-…). This is free and needs no service. It's the same proof the Track page accepts, so it only works for people who have already booked or enquired, which is everyone with history to see. A wrong number and a wrong reference get the same answer, and tries are limited (10 per 15 minutes per internet address, 10 an hour per number).
- **Mobile number + a six-digit code by SMS.** This is paid, and needs the settings below.

Which one leads:

- **Without SMS settings, on the live site:** only the reference. Booking and tracking work as always.
- **Without SMS settings, while developing:** the reference leads, and "Text me a code instead" prints the code in the terminal that runs `npm run dev`.
- **With SMS settings:** the code leads, and the reference stays as "Have a reference from us? Sign in with it".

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
