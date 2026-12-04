# GTM lead form: lead-source columns and email section

The contact form (`form#gtmForm` on `/contact-us/`) posts JSON to a Google Apps Script web app. That script is **not in this repo**. It writes the Google Sheet row and sends the "New GTM Website Lead" email from `events@octaloop.com` to `anupam@octaloop.com`.

The site now adds lead-source fields to that JSON. The Sheet and the email will not show them until the Apps Script below is merged into the existing project and the web app is redeployed.

Live endpoint (the one the site posts to):

`https://script.google.com/macros/s/AKfycbye43Z6vNU5yAreY6KMdDMTbLXRcnocqmhOSjA65vDIsOx3hAIWiMPPMWcd78y5x5K0/exec`

An older URL is commented out in the page and is not used.

## What the site sends

Existing keys are unchanged: `formType`, `name`, `company`, `email`, `website`, `service`, `budget`, `message`.

New keys, appended on every submit:

| JSON key | Sheet header to add | Meaning |
| --- | --- | --- |
| `utm_source` | UTM source | First-touch `utm_source` |
| `utm_medium` | UTM medium | First-touch `utm_medium` |
| `utm_campaign` | UTM campaign | First-touch `utm_campaign` |
| `utm_term` | UTM term | First-touch `utm_term` (blank if the landing URL had none) |
| `utm_content` | UTM content | First-touch `utm_content` (blank if the landing URL had none) |
| `referrer` | Referrer | `document.referrer` on the first landing, or `direct` |
| `landing_page` | Landing page | Full first-landing URL, including the query string |
| `first_seen` | First seen | ISO timestamp of that first landing |
| `submit_page` | Submit page | Full URL of the page at submit time |
| `last_utm_source` | Last UTM source | Latest visit that had UTMs (separate from first touch) |
| `last_utm_medium` | Last UTM medium | Latest `utm_medium` |
| `last_utm_campaign` | Last UTM campaign | Latest `utm_campaign` |
| `last_utm_term` | Last UTM term | Latest `utm_term` |
| `last_utm_content` | Last UTM content | Latest `utm_content` |

First touch is stored in `localStorage` (`octaloop_lead_first`) and cookie `octaloop_ft` (90 days, `Path=/`, `SameSite=Lax`). It is not overwritten. Last touch uses `octaloop_lead_last` / `octaloop_lt` and updates only when the URL has a UTM parameter.

## GA4 generate_lead

When the contact form's success popup is shown, the page sends one GA4 event through `gtag` to `G-RS8JQ4EFNP`:

`gtag('event', 'generate_lead', { form_id, service, budget, lead_source, lead_medium, lead_campaign, landing_page, referrer })`

`form_id` is `gtmForm`. `service` and `budget` are the selected form values. `lead_source`, `lead_medium`, and `lead_campaign` are the first-touch `utm_source`, `utm_medium`, and `utm_campaign`. `landing_page` and `referrer` are the first-touch landing URL and referrer (`direct` when the browser had none). The event does not include the name, email, phone, company, website, or message.

`/contact-us/` loads gtag for `G-RS8JQ4EFNP` with `send_page_view: false`, so this does not add a second page view next to Google Tag Manager. If `gtag` is missing, the submit still succeeds and the event is skipped. The services page has the same call in its copy of `handleFormSubmit`. The call runs once, at the success popup, which is the form's existing success signal. The Apps Script POST is started before that popup and is not awaited, because the browser often cannot read that cross-origin response.

In GA4 Admin, open the property for `G-RS8JQ4EFNP`, go to Admin → Events (or Admin → Key events), and mark `generate_lead` as a key event if it is not one already. GA4 often treats this recommended event as a key event automatically. Confirm the star is on so it is available in advertising and key-event reports.

## What Anupam has to do

1. Open the Google Sheet that receives these leads. In row 1, **to the right of the existing columns**, add these headers in this order:

   `UTM source`, `UTM medium`, `UTM campaign`, `UTM term`, `UTM content`, `Referrer`, `Landing page`, `First seen`, `Submit page`, `Last UTM source`, `Last UTM medium`, `Last UTM campaign`, `Last UTM term`, `Last UTM content`

2. Open the Apps Script bound to that sheet (the project deployed at the URL above). Extensions → Apps Script. Do **not** replace the project. Paste the two functions below into the existing script.

3. Where the script already appends the lead row, concatenate `leadSourceValues(data)` onto the end of that row. `data` means the object parsed from `e.postData.contents`. Keep every column you already write, in the same order, and put these 14 values after them so they line up with the new headers.

4. Where the script already builds the email body (subject `New GTM Website Lead`, from `events@octaloop.com`, to `anupam@octaloop.com`), append `leadSourceSection(data)` after the existing Name / Company / Email / Website / Service / Budget / Message lines. Do not change those lines.

5. Deploy → Manage deployments → edit the existing web app deployment → New version → Deploy. The URL must stay the same. The site does not need another change after that.

Example of the merge, using whatever variable already holds the parsed body (`data` here):

```javascript
sheet.appendRow([
  data.name,
  data.company,
  data.email,
  data.website,
  data.service,
  data.budget,
  data.message
  // ...any other columns this script already writes, unchanged
].concat(leadSourceValues(data)));

var emailBody = existingLeadBody; // the body you already send
emailBody += leadSourceSection(data);
```

If the row is built under different property names, map them as you already do and only add the `.concat(leadSourceValues(data))` and the `leadSourceSection(data)` call.

## Paste this into the Apps Script

```javascript
/**
 * Lead-source additions for the GTM website lead form.
 * Merge into the existing project. Do not replace doPost.
 * Column order must match the new Sheet headers, left to right.
 */
function leadSourceValues(data) {
  data = data || {};
  return [
    data.utm_source || '',
    data.utm_medium || '',
    data.utm_campaign || '',
    data.utm_term || '',
    data.utm_content || '',
    data.referrer || 'direct',
    data.landing_page || '',
    data.first_seen || '',
    data.submit_page || '',
    data.last_utm_source || '',
    data.last_utm_medium || '',
    data.last_utm_campaign || '',
    data.last_utm_term || '',
    data.last_utm_content || ''
  ];
}

function leadSourceSection(data) {
  data = data || {};
  function line(label, value) {
    return label + ': ' + (value || '');
  }
  return [
    '',
    'Lead source',
    'First touch',
    line('UTM source', data.utm_source),
    line('UTM medium', data.utm_medium),
    line('UTM campaign', data.utm_campaign),
    line('UTM term', data.utm_term),
    line('UTM content', data.utm_content),
    line('Referrer', data.referrer || 'direct'),
    line('Landing page', data.landing_page),
    line('First seen', data.first_seen),
    line('Page at submit', data.submit_page),
    'Last touch',
    line('UTM source', data.last_utm_source),
    line('UTM medium', data.last_utm_medium),
    line('UTM campaign', data.last_utm_campaign),
    line('UTM term', data.last_utm_term),
    line('UTM content', data.last_utm_content)
  ].join('\n');
}
```
