# Kurent newsletter

`drop01.html` is the first newsletter email ("O Drop 01 está quase"), built with tables and inline styles so it renders in Gmail, Outlook and Apple Mail.

## How to send
1. Upload the `img/` folder to public hosting: in Shopify, *Conteúdo > Ficheiros*, or the email service's own image library.
2. In `drop01.html`, replace every `img/...` with the full address (`https://...`) of the uploaded image.
3. Replace the `#` links with the real addresses (shop, product pages, Instagram, TikTok, YouTube, Strava).
4. Paste the HTML into the email service:
   - **Shopify Email**: the built-in editor uses blocks; recreate the sections or use an app that accepts custom HTML.
   - **Klaviyo / Mailchimp**: create a campaign with "custom HTML / code your own" and paste the file.
5. `{{ unsubscribe_link }}` is the unsubscribe link. Replace it with your service's tag if it is different (Mailchimp: `*|UNSUB|*`, Klaviyo: `{% unsubscribe %}`).
6. Suggested subject: **O Drop 01 está quase.** Preview text is already in the file.

Always send a test to yourselves (Gmail and iPhone) before sending to the list.
