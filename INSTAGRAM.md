# Instagram feed

The account is **@cajs_joinery**. Both the post carousel and the image-only Recent
Projects gallery read `data/instagram.json`. No account token is sent to visitors.
Until the account is connected, the site shows a link to the real profile rather
than invented posts or an empty carousel.

## Connect the account

1. Use an Instagram **Business or Creator** account and a Meta Business app with
   Instagram API with Instagram Login enabled.
2. In Meta's app dashboard, add `cajs_joinery` under **Instagram > API setup with
   Instagram business login**. Generate a long-lived user access token for this
   account with `instagram_business_basic` permission. Complete Meta's account
   authorization and any required app roles or access review.
3. Open the CAJS repository's **Settings > Secrets and variables > Actions**.
   Add a repository secret named `INSTAGRAM_ACCESS_TOKEN` containing that token.
   Do not put the token in source files, the browser, an issue, or chat.
4. Open **Actions > Publish CAJS website > Run workflow**. The next successful
   deployment includes the latest posts and their photo gallery.

GitHub Pages must use **GitHub Actions** as its publishing source. The supplied
workflow deploys on pushes, manual runs, and every six hours. It downloads up to
12 posts and 24 photographs, including photographs from carousel posts. Reels
appear in the post feed as preview cards linking to Instagram; video frames are
not added to the photo-only project gallery. The original photo files are served
from the site so expiring Instagram CDN URLs cannot break the galleries.

A Meta App Dashboard token normally lasts 60 days. Renew it before expiry and
replace the GitHub secret. If a refresh fails, publishing stops and the previous
live deployment remains available. The Actions log shows the failure without
printing the token.

Public embeds for individual post links are a separate option. They do not
discover the account's latest posts or provide a photo-only media gallery.

References:
- [Meta: Get started with Instagram API with Instagram Login](https://developers.facebook.com/documentation/instagram-platform/instagram-api-with-instagram-login/get-started)
- [Meta: Instagram oEmbed](https://developers.facebook.com/docs/graph-api/reference/instagram-oembed)
