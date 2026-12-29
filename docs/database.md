# Database

Neon Postgres in production. Without `DATABASE_URL` the app uses a local database in `./data`, so it runs with no setup.

- The schema lives in `migrations/`, one numbered SQL file per change. `npm run db:setup` runs those that haven't run yet, over the direct connection. Never edit a file that has already run; add the next number.
- The app uses the pooled connection. Every query is in `lib/`, with values passed as parameters.

| Table | Holds |
| --- | --- |
| `vehicles` | Cars for sale. `price` null means "Price on request". Public pages show rows that are `published` and not `sold`. `demo` rows are labelled and kept out of search engines. |
| `vehicle_media` | Photos, 360° frames, videos and 3D models, ordered by `position`. The first exterior photo is the cover. `file` is a Cloudinary ID, or a path starting with `/` for files in `public/`. |
| `services` | Workshop services and their pages. |
| `customers` | One row per phone number. Repeat requests only fill gaps; they never overwrite a name or email. |
| `customer_vehicles` | Cars that customers bring in, with the next service date and mileage. |
| `enquiries` | Car enquiries, viewings, selling requests and general messages (`type`). Selling details are in `details`. |
| `service_bookings` | Workshop bookings. |
| `follow_up_notes` | Staff notes and every status change, for one enquiry or one booking. |
| `vehicle_service_history` | Work done, on a car for sale or a customer's car. |
| `customer_notifications` | Service reminders that staff sent. |
| `sign_in_codes` | The latest sign-in code for each mobile number, as a keyed hash, with wrong tries counted. See `docs/sms.md`. |
| `customer_sessions` | Customers signed in (hashed tokens, 60 days). |
| `messages` | Email with customers, one conversation per address. |
| `page_views` | One row per page opened, for analytics. No cookie and no internet address are stored. |
| `staff_users`, `staff_sessions` | Staff accounts (scrypt hashes) and sign-ins (hashed tokens, 12 hours). |
| `attempts` | Counts recent form and sign-in attempts. Cleared after a day. |
| `meta` | The key used to sign customer tracking cookies. |

## Rules kept by the code

- Two people can't take the last place in a time slot: `lib/slots.ts` makes requests for the same day take turns.
- Staff changes check the status that was on screen, so nobody overwrites a colleague's update.
- A booking can only move along the steps in `bookingMoves` (`lib/options.ts`).
