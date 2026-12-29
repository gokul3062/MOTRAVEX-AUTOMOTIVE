# Sign in with Google

Free. Customers press **Continue with Google** on `/account`. The first time, they also confirm their mobile number (by text code, or by a reference until SMS is set up), because bookings are kept by mobile number. After that, Google alone signs them in.

The button shows only when `NEXT_PUBLIC_GOOGLE_CLIENT_ID` is set.

## Getting the client ID (about 10 minutes)

1. Go to console.cloud.google.com and create a project named `MOTRAVEX`.
2. Open **APIs & Services → OAuth consent screen** (Google now calls it **Google Auth Platform**):
   - App name `MOTRAVEX AUTOMOTIVE`, a support email, and your logo if you have one.
   - Audience **External**.
   - App domain: your site's address, plus links to `/privacy` and `/terms`.
   - Scopes: only the basic ones (`openid`, `email`, `profile`). These don't need Google's review.
   - Publish the app, so it's no longer limited to test users.
3. Open **Clients → Create client → Web application**:
   - **Authorised JavaScript origins:** `http://localhost:3000` and `http://localhost`, then your live address, such as `https://motravex.in`, once you have it.
   - No redirect address is needed.
4. Copy the **Client ID**, which ends in `.apps.googleusercontent.com`. Put it in `.env.local` as `NEXT_PUBLIC_GOOGLE_CLIENT_ID=…`, and in Vercel's settings once the site is live. It isn't a secret: it's visible in the page. There is no client secret to keep.
5. Restart `npm run dev`.

## How it is kept safe

- Google signs the token it gives the browser. The server checks that signature with Google's published keys, and checks the token was made for this site, is still fresh and came from Google.
- We keep Google's permanent account ID (`customers.google_sub`), never a Google password. Google's verified email fills the customer's email only if it was empty.
- A Google account is linked only after its owner proves the mobile number, so nobody can reach someone else's bookings through Google.
