# Roadmap

- [x] Fix named MP3/WAV device downloads with accessible phone save/share fallback; preserve purchase authorization and preview playback
- [x] Verify browser download events, filenames, byte-for-byte MP3/WAV identity, retries and errors at 1280/390/320; verify real signed-out guards and playback with writes intercepted

- [x] Audit All Access isolation; fix private Customers contact/payment mapping and Dahlia invoice references without shared data/settings changes
- [x] Verify synthetic retry fixtures, desktop/mobile Customers and library, real MP3/WAV bytes, PDF generation and signed-out/signature guards
- [ ] Complete a real Stripe TEST checkout through account claim and entitlement delivery — blocked: no disposable local data/auth stack, isolated test-only payment/webhook path or intercepted-email environment is configured; existing enrollment/benefits, webhook writes and claim emails use shared infrastructure. Do not provision or enable it without a separate request.

- [x] Hide public membership promotions; add seven-activation secret offer and private validated contact handoff
- [x] Verify mobile/desktop reveal, direct links, playback and mocked member/form flows; later checks blocked all writes. Initial playback checks recorded preview-play analytics, which were left untouched.

- [x] Verify mobile cart topmost Escape, focus restoration, empty browsing action and accurate filtered count without orders or publishing

- [x] Unify artist-facing palette and polish member login, offers, and empty states in preview only
- [x] Verify desktop/mobile and isolated active-member fixture UI without payments, emails or activation

- [x] Simplify All Access catalog banner and shared accessible offer sheet
- [x] Replace member hub with four focused My Access tasks and streamlined navigation
- [x] Add protected Memberships admin views while retaining the separate isolated demo admin
- [x] Verify mobile/desktop offers, member/admin navigation, playback and regression tests without publishing

- [x] Build isolated KRAZYJAY ALL ACCESS demo checkout, member hub, library, voting and admin preview
- [x] Add secure undeployed schema, server functions and Stripe sandbox integration without real entitlements
- [x] Add catalog navigation, compact banner and license-drawer member upsell while preserving existing sales
- [x] Test pricing/rules, checkout states, claims, monthly limits, voting, replies, mobile and existing storefront
- [x] Apply isolated production All Access schema with activation OFF and scoped global-video phone protection
- [x] Replace demo customer flows with authenticated $97 annual billing and Stripe-hosted eligible pay-later checkout
- [x] Connect server-verified lifecycle, claims/downloads, 50% STEM upgrades, questions, voting, alerts and admin controls
- [x] Test build, pricing, authorization and member/admin flows without activation, live payments, emails or publishing
- [ ] Exercise a real Stripe sandbox transaction and registered webhook delivery — blocked: activation remains OFF and the available account lacks admin access; test webhook events and mock/rollback lifecycle checks are verified

- [x] Build secure on-site $0 promo claims and celebratory buyer form
- [x] Reuse personalized license/file delivery, admin alerts and duplicate-safe promo counting
- [x] Verify sandbox free claims, Stripe mixed/paid pricing, retry behavior, PDFs, email acceptance and mobile preview; nothing published
- [ ] Verify admin-screen promo labels — blocked: available authenticated account lacks admin access; saved rows and email logs verified

- [x] Allow validated 100% beat promos and no-card checkout with buyer identity
- [x] Preserve actual discounted amounts and tier-specific personalized delivery
- [x] Make fulfillment/redemptions duplicate-safe and failed delivery retryable
- [x] Test free, mixed-tier and paid orders; verify delivery links and paperwork (test recipient: jason@krazyjay.com)

- [x] Fix live catalog title search and stable relevance ranking without changing beat data
- [x] Test search variants, clear/Enter, filters and first visible results in preview

- [x] Build compact responsive purchase drawer with pinned actions
- [x] Add YouTube purchase-link sharing and CTA copy
- [x] Add attributed funnel tracking and secure paid-event deduplication
- [x] Add admin campaign reporting
- [x] Verify build and responsive purchase/share flows without payment or publishing
- [x] Add compact YouTube links that preserve purchase and campaign tracking
- [x] Add compact Instagram links that preserve purchase and campaign tracking
- [x] Add admin-created beat payment links with license, optional code and buyer email
- [x] Open links directly into embedded checkout with server-validated pricing, discount and delivery
- [x] Verify link creation and checkout presentation without making a purchase or publishing (completed in prior payment-link work)
