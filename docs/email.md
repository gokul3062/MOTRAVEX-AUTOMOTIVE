# Connecting email

The admin can send email to customers and show their replies. It uses [Resend](https://resend.com) and needs a domain you own.

1. Create a Resend account and add your domain under **Domains**. Resend lists a few DNS records; add them where you bought the domain and wait for **Verified**.
2. Under **API Keys**, create a key. Put it in `RESEND_API_KEY`.
3. Set `MAIL_FROM` to a sender on that domain, such as `MOTRAVEX <service@yourdomain.com>`.
4. For replies, open **Emails > Receiving** and copy your receiving address. Put an address there in `MAIL_REPLY_TO`.
5. Under **Webhooks**, add `https://yourdomain.com/api/mail` for the event `email.received`. Put its signing secret in `RESEND_WEBHOOK_SECRET`. This step needs the live site, because Resend can't reach your computer.
6. Optional: set `MAIL_ALERTS` to the addresses that should hear about each new request.

The settings go in `.env.local` on your computer, and in the hosting provider's environment settings for the live site. Restart the site afterwards.

## What is sent without anyone pressing a button

- A confirmation when a customer sends a request and gave an email address.
- An update when a booking is confirmed, moved, started, finished, turned down or cancelled.
- An alert to `MAIL_ALERTS` for every new request.

A failed email never stops the booking or enquiry it belongs to. The reason is written to the server log.
