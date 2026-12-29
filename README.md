# Elferhütte homepage

A modern, multilingual Astro homepage for the Elferhütte in Neustift im Stubaital.

## Stack

- Astro 7
- Statically generated German, English and Italian pages
- Local, curated Elferhütte photography in `src/assets/elferhuette`
- Photo gallery with lightbox; third-party photos (Wikimedia Commons, CC BY / CC BY-SA) are credited via `credit` in `galleryItems` (`src/data/site.ts`)
- Price list and history timeline (historic photos from the original elferhuette.at), maintained per language in `src/data/site.ts`

## Run locally

```powershell
npm install
npm run dev
```

## Production build

```powershell
npm run build
```

The static deployment files are generated in `dist\`.

## Enquiry form

The form in the contact section (`src/components/EnquiryForm.astro`, texts in `src/data/enquiry.ts`) sends enquiries through the Vercel function `api/inquiry.js` via SMTP (A1) to haas@elferhuette.at. Reply-To is the guest's address.

Environment variables in Vercel (redeploy after changing them):

- Required: `SMTP_USER`, `SMTP_PASS` – login of an @elferhuette.at mailbox. The domain uses DMARC `p=reject`, so the sender must be an @elferhuette.at address.
- Optional: `SMTP_HOST` (default `bsmtp.a1.net`, A1 Business Mail), `SMTP_PORT` (587), `INQUIRY_TO`, `INQUIRY_FROM`

If sending fails, guests can send the prepared enquiry themselves via Gmail, Outlook.com or "copy text". Spam protection: hidden honeypot field, minimum fill time and origin check.

`npm run dev` does not run the function, so locally the form always shows this fallback.

### Replying to enquiries

Each enquiry email has two buttons, "Angebot erstellen" and "Bestätigung erstellen". They open the internal page `/antwort/` (`src/pages/antwort.astro`, not linked, `noindex`) with the enquiry filled in. Staff check it there, then open it in Outlook and send it themselves; the page sends and stores nothing.

- Email texts in all languages, the deposit (`DEPOSIT`) and the price calculation are in `src/lib/replyEmail.ts`. Prices come from the German price list in `src/data/site.ts`.
- The enquiry data is in the link after the `#`, so browsers do not send it to the web server.
- The template files used outside the website contain copies of these texts and must be regenerated when texts or prices change.

## Before publishing

Please confirm current opening hours, overnight availability and any final arrival information. Contact details are based on the current public Elferhütte website.
