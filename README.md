# Đặc sản 3 Miền — Front-end

## Tài liệu đồ án

- [Báo cáo](BAO_CAO_CSN_207.pdf)
- [Slide thuyết trình](SLIDE_CSN_207.pptx)
- [Poster](POSTER_CSN_207.pdf)

University project: **"Thiết kế Front-end cho Website cửa hàng bán đặc sản"**.
An online store for Vietnamese specialties from the three regions — **Miền Bắc, Miền Trung, Miền Nam**.

- Live site: https://dac-san-3-mien.vercel.app
- Student: Võ Tuấn Tú, class DA24TTB
- Supervisor: ThS. Phạm Minh Đương

> **A front-end project with a small backend.** Shop data (products, accounts, cart, orders) is kept in the browser with
> `localStorage`: there is **no database of accounts or orders and no real authentication**. The server only does a few things
> in API routes: the CAPTCHA check, the admin login, receiving bank-transfer webhooks (stored in Redis) and checking Google
> sign-in tokens. See "Small backend: automatic bank transfers and Google sign-in".

---

## Technology

| Tool | Version | Used for |
| --- | --- | --- |
| Next.js (App Router) | 16.5.1 | pages and routing |
| React | 19.3 | user interface |
| TypeScript | 5.9 | types |
| Tailwind CSS | 3.4 (LTS) | styling (design tokens in `tailwind.config.ts`) |

Extra libraries: `qrcode` (draws the VietQR code in the browser), `@upstash/redis` (stores received transfers, server only)
and `google-auth-library` (checks Google ID tokens, server only). No state manager, no UI kit.

## Run the project

Requirements: Node.js 20.9 or newer.

```bash
npm install
npm run dev
```

Open the address printed in the terminal (usually http://localhost:3000).

**Environment variables (optional for `npm run dev`).** Copy `.env.example` to `.env.local` and fill it in:

| Variable | Used for | When empty |
| --- | --- | --- |
| `NEXT_PUBLIC_BANK_BIN`, `NEXT_PUBLIC_BANK_NAME`, `NEXT_PUBLIC_BANK_ACCOUNT_NO`, `NEXT_PUBLIC_BANK_ACCOUNT_NAME` | the account printed in the bank-transfer QR code | a **sample** account (`0000000000`) with a "do not transfer" warning |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY` | the Cloudflare Turnstile CAPTCHA on `/dang-ky` and `/dang-nhap-quan-tri` | dev: Cloudflare's **test keys** (always pass). Production: registration and admin login are refused until real keys are set |
| `SEPAY_WEBHOOK_SECRET` | checks the signature of SePay webhooks (server only) | every webhook is refused (401); transfers are confirmed by hand |
| `KV_REST_API_URL`, `KV_REST_API_TOKEN` | Upstash Redis (created by the Vercel Marketplace; `UPSTASH_REDIS_REST_URL` / `_TOKEN` also work) | dev: transfers are kept in memory until the server stops. Production: the payment routes answer 503 |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | "Sign in with Google" (public value) | the Google button is not shown |
| `ADMIN_PASSWORD_HASH`, `ADMIN_SESSION_SECRET` | the admin login (see "Admin login" below); create both with `npm run admin:hash` | admin login is refused **in every environment** and `/dang-nhap-quan-tri` names the missing variables |

`.env.local` is ignored by git; never commit real keys.

| Command | What it does |
| --- | --- |
| `npm run dev` | development server |
| `npm run build` | production build |
| `npm run start` | runs the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm run admin:hash` | asks for an admin password in a hidden prompt and prints `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` |

> Both `npm run dev` and `npm run build` use Turbopack (the Next.js 16 default). The only web font, Lora, is loaded with
> `next/font/local` from `src/app/fonts`, so neither the dev server nor the build downloads fonts from Google Fonts.

## Demo accounts and passwords

**Customers** create their own accounts on **/dang-ky**. There is no sample customer account.

**Admin:** the admin password is not published; the author gives it to the lecturer directly. The admin is not an account in
`localStorage`: open **`/dang-nhap-quan-tri`** (no link points to it from the shop) and type the admin password.

> ⚠️ **Customer login is a front-end simulation. It is NOT secure and it is NOT real authentication.**
> Customer credentials are stored **only for front-end demonstration purposes**:
>
> - Every customer account is a record in the browser's `localStorage`, and its **password is saved there as
>   plain text** (field `password`). "Logging in" only compares what you typed with that saved text (`src/lib/password.ts`).
> - Anyone who opens the browser developer tools can read every customer password and change any customer account.
> - It needs no special browser feature (no Web Crypto), so it works the same on `http://localhost`, on a plain
>   `http://192.168.x.x` address (a phone on the same Wi-Fi) and on `https://`.
> - The customer page guards only improve the user experience of the demo — they protect nothing.
> - **Never type a real password into this website.** A real store needs a server, a database and proper
>   authentication (hashed passwords, sessions).

## Admin login (protects the admin pages only)

**What it protects:** the **entrance to the admin interface** (every page under `/admin`).
**What it does NOT protect:** the shop data (products, orders, customer accounts, discount codes, reviews). That data still
lives in the `localStorage` of each browser, so anyone using that browser can read and change it with the developer tools,
admin login or not. Customer passwords are still plain text (see above).

How it works:

1. `/dang-nhap-quan-tri` sends the password and a Turnstile token to `POST /api/admin/login` (a Next.js Route Handler, runs on the
   server). The server checks the CAPTCHA, then compares the password with the **scrypt hash** in `ADMIN_PASSWORD_HASH`. The
   password itself is never stored anywhere; the hash is only in the server's environment variables, never in the code.
2. If it matches, the server sets a cookie `tt_admin`: a session that expires after **2 hours**, signed with HMAC-SHA256 using
   `ADMIN_SESSION_SECRET`, `httpOnly` (page JavaScript cannot read it), `SameSite=Strict`, and `Secure` when the request came over
   https (Vercel). Over plain `http://` (for example `npm run start` opened at `http://192.168.x.x` on the same Wi-Fi) it is sent
   without `Secure`, otherwise the browser would drop it. A second, readable cookie `tt_admin_hint` only tells the page to show
   the "Quản trị" link in the menu; it gives no permission.
3. `src/proxy.ts` runs on the server before every `/admin` page. Without a valid `tt_admin` cookie it redirects to
   `/dang-nhap-quan-tri` and the admin page is not sent. Editing `localStorage` no longer opens `/admin`.
4. "Đăng xuất" (at the bottom of the admin side menu from `lg` up, in the top bar below `lg`; one at a time) calls `POST /api/admin/logout`, which deletes both cookies in that browser. Sessions are not
   stored on the server, so a session cookie copied elsewhere stays valid until it expires (at most 2 hours), unless
   `ADMIN_SESSION_SECRET` is changed (that ends every session).
5. **Guessing passwords:** besides Turnstile, every wrong password makes **that IP address** wait longer before the next try:
   1, 2, 4, 8 … seconds, at most 5 minutes; a correct password resets it. Only one attempt per IP is checked at a time, so sending many requests at once does not skip the wait. ⚠️ The counter lives in the **memory of one server
   instance**: on Vercel requests can reach different instances, which also stop when idle, so it slows guessing down but is not a
   hard limit. With the Cloudflare **test** keys the CAPTCHA always passes, so set real keys for it to count.
6. Missing `ADMIN_PASSWORD_HASH` or `ADMIN_SESSION_SECRET`: admin login is refused everywhere (there is no default password), and
   the login page lists the variables to set.

### Set it up on your computer

1. `cp .env.example .env.local`
2. `npm run admin:hash`, type the admin password twice (nothing is shown while typing; at least 12 characters). The script never
   accepts the password as a command-line argument or through a pipe.
3. Paste the two printed lines (`ADMIN_PASSWORD_HASH=…`, `ADMIN_SESSION_SECRET=…`) into `.env.local`, restart `npm run dev`
   (or `npm run build` + `npm run start`), then open `/dang-nhap-quan-tri`.

### Set it up on Vercel

1. On your computer run `npm run admin:hash` (step 2 above) and keep the two printed lines.
2. Vercel → your project → **Settings → Environment Variables** → add `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` with those
   values. Tick **both Production and Preview** (Preview deployments of other branches need them too).
3. **Redeploy** (Deployments → … → Redeploy), because environment variables are read when a deployment starts.
4. Open `https://<your-site>/dang-nhap-quan-tri` to check. Changing `ADMIN_SESSION_SECRET` later logs every admin out.

### Real Turnstile keys (so the CAPTCHA really checks)

1. Sign in to the Cloudflare dashboard (free plan) → **Turnstile** → **Add widget**.
2. Name it, add your domains (for example `dac-san-3-mien.vercel.app`, and `localhost` if you want it locally), widget mode
   **Managed**, then create it.
3. Copy the **Site Key** to `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **Secret Key** to `TURNSTILE_SECRET_KEY` (Vercel:
   Production and Preview; locally: `.env.local`), then redeploy. The site key is public by design; never commit the secret key.

## Small backend: automatic bank transfers and Google sign-in

| Route | What it does |
| --- | --- |
| `POST /api/payments/sepay` | SePay webhook. Refuses a body over 16 KB with 413 (from `Content-Length`, or while reading when there is none, without reading the rest), checks the HMAC-SHA256 signature on the raw body, keeps only incoming money whose content holds a transfer content of this shop, stores it in Redis, answers `{"success": true}` |
| `GET /api/payments/status?code=<paymentRef>` | `{ amountPaid, transfers: [{ id, amount, at }] }` for that content, nothing else. At most 120 requests per minute per IP (counter in Redis), then 429 with `Retry-After` |
| `POST /api/auth/google` | checks a Google ID token (signature, audience, issuer, expiry, `email_verified`) and returns `{ sub, email, name, picture }` |

### How automatic confirmation works

1. A new bank-transfer order gets `paymentRef`, e.g. `TT000001K7QX2M`: `TT`, the order number, 6 random characters. It is
   the transfer content in the QR code. The order code `TT-000001` cannot be used: every browser counts from 1, so two
   customers would share it. Orders saved before this have no `paymentRef` and are confirmed by hand.
2. The bank tells SePay, SePay calls the webhook. Each transaction is one field of the Redis hash `pay:<paymentRef>`, keyed
   by SePay's transaction `id`, so a repeated delivery is not counted twice. Only the content, amount, time and id are kept,
   for 90 days.
3. Orders live in the browser, so the browser that holds the order fetches the status: the QR box every 5 seconds (paused
   while the tab is hidden, stops after 15 minutes, or at once when the server answers 503 (not configured) or 400, with a
   "check again" button); purchase history and order lookup once when
   opened, for orders still waiting for money **and cancelled orders** with a transfer content (`paymentRefToCheck`), so money
   that arrives after a cancellation is still recorded; the Admin order page once when opened. Before a customer cancels a
   bank-transfer order, the server is asked again (see "Customers cancel" below).
4. `recordTransfers` (StoreContext) adds up the transfers. Total reached or exceeded: "Đã thanh toán", `paidAt` set, a
   "Chờ xác nhận" order becomes "Đã xác nhận". Less: "Thanh toán một phần", with a new QR code for the missing amount.
   Overpaid: Admin sees the amount to return. Cancelled order that receives money: Admin sees "Cần hoàn tiền".

⚠️ The amount is compared in the browser and the order is in `localStorage`, so this is **not** protection against a
customer editing their own data. A real shop keeps orders on the server. The Admin sees only orders of the same browser.

### Set up Upstash Redis (Vercel)

1. Vercel → the project → **Storage** (or Marketplace) → **Upstash** → Redis → create a database near Vietnam.
2. Connect it to the project for Production and Preview. Keep the default variable names (`KV_REST_API_URL`,
   `KV_REST_API_TOKEN`).
3. Redeploy. Local development does not need Redis.

### Set up SePay

Create the secret first: `openssl rand -hex 32`. Put it in Vercel as `SEPAY_WEBHOOK_SECRET` and paste the same value into
the webhook. The webhook URL is `https://<production domain>/api/payments/sepay` (preview deployments are behind Vercel's
deployment protection, which SePay cannot pass).

Webhook settings: authentication **HMAC-SHA256**, Content-Type **application/json**, transaction type **money in**, and
turn on **"Tự động gửi lại khi server trả lỗi"**. Optional: payment code structure prefix `TT`, suffix exactly 12 characters,
digits and letters (the server also reads the raw content, so it works without this).

**Try it with SePay Test mode** (no real money):

1. my.sepay.vn → **Test mode** in the sidebar.
2. Test mode → **Tài khoản ngân hàng** → **Thêm tài khoản** → **Tạo thủ công**.
3. Test mode → **Tích hợp Webhook** → **Thêm webhook** with the URL and settings above (a Test mode webhook has its own
   secret field: use the same value as `SEPAY_WEBHOOK_SECRET`).
4. On the website place a bank-transfer order and keep the QR page open.
5. Test mode → **Mô phỏng giao dịch**: money in, the amount, and the order's transfer content (`TT…`) as content.
6. The QR page changes within a few seconds. Delivery results are under **Tích hợp Webhook** → **Lịch sử gửi**.

**When the real bank account can be linked:**

1. Link it in SePay (live mode). Check the bank's page in SePay's documentation: some account types receive only through a
   virtual account, and then the QR code must use that number.
2. In Vercel set `NEXT_PUBLIC_BANK_BIN`, `NEXT_PUBLIC_BANK_NAME`, `NEXT_PUBLIC_BANK_ACCOUNT_NO`,
   `NEXT_PUBLIC_BANK_ACCOUNT_NAME` (no code change is tied to a bank), then redeploy: these are built into the pages.
3. Create the **live** webhook with the same settings and add the account to it (accounts linked later are not added by themselves).
4. Place the smallest possible order, pay it for real and check **Lịch sử gửi**.

**Not certain from SePay's documentation** (check in **Lịch sử gửi**):

- It does not say whether an automatic retry or a manual replay signs again with a new timestamp. SePay advises refusing a
  timestamp more than 5 minutes old; the server **accepts up to 24 hours** instead, so retries (about 33 minutes in total)
  and a manual replay the same day work either way. A captured request sent again cannot add money twice, because
  transfers are deduplicated by SePay's transaction `id`. A replay of a request signed more than 24 hours ago gets 401.
- The format of the secret key is not described; the samples use the string as it is, and so does the server.
- It is not said whether Test mode needs any real bank link.

**Try it on your computer** (any value works as the test secret):

```bash
SEPAY_WEBHOOK_SECRET=test-secret npm run dev
# in another terminal; replace TT... with the transfer content on the QR page
body='{"id":1,"transferType":"in","transferAmount":100000,"content":"TT000001K7QX2M","transactionDate":"2026-12-09 10:00:00"}'
ts=$(date +%s)
sig=$(printf '%s.%s' "$ts" "$body" | openssl dgst -sha256 -hmac test-secret -r | cut -d' ' -f1)
curl -i http://localhost:3000/api/payments/sepay -H "Content-Type: application/json" \
  -H "X-SePay-Timestamp: $ts" -H "X-SePay-Signature: sha256=$sig" --data-binary "$body"
```

Use a new `id` for every new transfer. The same `id` again is ignored.

### Set up Sign in with Google

1. [Google Cloud Console](https://console.cloud.google.com/) → create a project → set up the OAuth consent screen (app name,
   support email; the basic `openid email profile` scopes are enough).
2. Create an **OAuth client ID** of type **Web application**. **Authorized JavaScript origins**: `http://localhost`,
   `http://localhost:3000` and `https://<production domain>`. No redirect URI is needed.
3. Put the client ID in `.env.local` and in Vercel as `NEXT_PUBLIC_GOOGLE_CLIENT_ID`, then restart / redeploy.
4. If the consent screen is in "Testing" status, add the accounts that will try it as test users.

Google refuses plain `http://` LAN addresses (the phone demo): there, use email and password.

An email that already has an account signs in to that account (matched by Google's `sub` first, then by email). A new one is
created without a password, so it cannot log in with a password. The admin login is not affected.

## Security headers

`next.config.ts` sends on every address: `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`
(`no-referrer-when-downgrade` in `npm run dev` only, which Google requires for its button on `http://localhost`),
`Content-Security-Policy: frame-ancestors 'none'` and `X-Frame-Options: DENY` (no site may put this one in a frame); the
`X-Powered-By` header is off. The policy has no `script-src` / `img-src` rules, so it does not limit what the pages load.

## Show the demo on phones (same Wi-Fi)

1. Connect the computer and the phones to the **same Wi-Fi**.
2. Start the project on the computer: `npm run dev` (or `npm run build`, then `npm run start`).
3. In the phone's browser, open the **Network** address printed in the terminal, for example `http://192.168.1.20:3000`.
   (If the Wi-Fi changed after the server started, restart the server so the printed address is the current one.)

Login, registration and "change password" work over this plain `http://` address. The admin login works there too when the
admin variables are set (the session cookie is sent without `Secure` over `http://`).

Remember that **every browser keeps its own data** (see below): an account registered, or an order placed, on a phone
exists only in that phone's browser. It does not appear in the Admin pages opened on the computer.

## Pages

| Route | Page |
| --- | --- |
| `/` | Homepage, top to bottom (components in `src/components/home`): **banner** laid out like a food magazine (4 pages: ba miền, Miền Bắc, Miền Trung, Miền Nam; text column on the region's colour, the photo from `public/images/banner` left uncovered; a four-tab index underneath whose top line runs as a 3-second progress bar; previous / pause / next buttons, faint until the pointer is over the banner or they have keyboard focus; pauses on hover and keyboard focus; no auto-play with "reduce motion"). **Promise strip**: free shipping from 300.000₫ (`FREE_SHIPPING_MIN`), province and brand on every product, careful packing with free gift wrap, COD or VietQR; each links to the page that explains it. **"Hành trình ba miền"** (section id `san-pham`): a simplified map of Vietnam coloured by region (borders from `provincesByRegion`), with Phú Quốc, small coastal islands and the Hoàng Sa and Trường Sa archipelagos; hovering or clicking a region's land or islands selects it (the sea and gaps keep the current one; one region is always selected, Miền Bắc first) and shows up to 3 in-stock products of it (best sellers first, `getBestSellers`) and a button to `/san-pham?region=bac\|trung\|nam`. From `lg` the region buttons sit beside the map; below `lg` they are three tabs above it (arrow keys work). **"Sản phẩm đang khuyến mãi"** (section id `san-pham-khuyen-mai`): every in-stock product that has an old price higher than its price, biggest discount first, up to 5 in ONE row (4 visible on a computer, 3 or 2 on tablets, swipe on a phone, arrow buttons when some are hidden); it disappears when there is none, so the Admin puts a product in or out by filling or clearing "Giá cũ". **"Bán chạy"**: up to 4 products wearing a "Bán chạy" badge; while the shop has sold nothing it is replaced by **"Quà biếu"**. **"Sản phẩm mới"**: up to 4 in-stock products of the "Hàng mới về" collection, newest first (the collection itself is the "Mới" badge: added by the Admin in the last 30 days, at most 6; `newArrivals` in `src/lib/products.ts`), with "Xem tất cả" to `/san-pham?bo-suu-tap=hang-moi`; hidden when there is none. **"Ghép hộp quà ba miền"**: a fine-line drawing of a three-slot box holding the photos of one random in-stock product per region (new on every page load, each links to the product; `showcaseBox`), a "Ghép hộp quà" button to `/hop-qua`, and the 2 questions (occasion, budget per item) that open `/hop-qua` with the box already filled; an option that would leave all three regions empty is disabled with "Chưa có món" (`unavailableReason` in `src/lib/giftBox.ts`). **"Đặc sản trứ danh"**: up to 4 geographical-indication products. All these shelves use the criteria of "Gợi ý nhanh" (`src/lib/products.ts`), hide themselves when empty and link to `/san-pham?bo-suu-tap=…`; "Quà biếu" and "Đặc sản trứ danh" put products not already shown higher up first. **"Cảm nhận của khách hàng"**: the 3 newest real reviews with a comment, whatever the number of stars, the overall average, and "Xem tất cả N đánh giá", which opens a drawer (from the right; from the bottom on phones) with a star filter whose rows show each level's count and share, sorting by newest or highest, and every review with its product; it closes with ×, Esc or the backdrop. The whole block is hidden while there are no reviews (nothing is pre-written). All product cards are the `/san-pham` card (`CatalogProductCard`); sections fade in once when scrolled to, except with "reduce motion" |
| `/san-pham` | Product list, redesigned. The page title ("Tất cả sản phẩm", the `h1`) is for screen readers only (`sr-only`), so the quick picks start right under the menu. **"Gợi ý nhanh"** (`QuickPicks`): one row of chips (never wrapped), each with an SVG icon and a product count, for collections the left filters (region, province, brand, price) do not offer. **Bán chạy** = the products wearing a "Bán chạy" badge; **Hàng mới về** = the products wearing a "Mới" badge (both read the same `productBadges` result as the cards); **Được đánh giá cao** = average of at least 4.5 stars from at least 3 reviews (`ratingsByProduct`); **Quà biếu** = products tagged with the gift-box occasion "Quà Tết" or "Biếu ông bà, bố mẹ" (`Product.occasions`, editable in Admin); **Ăn vặt, nhâm nhi** = products tagged with that occasion; **Đặc sản trứ danh** = products whose brand is of kind "Chỉ dẫn địa lý" (geographical indication) in `src/data/brands.ts`; its chip shows the note "Sản phẩm mang chỉ dẫn địa lý được Nhà nước bảo hộ" on hover or keyboard focus (Esc closes it). The criteria are functions in `src/lib/products.ts` (`productCollections`). A chip with 0 products is hidden, so a fresh browser shows the last three; the others appear once there are sales, reviews, low stock or products added by the Admin. One collection at a time, clicking it again clears it; it combines with the left filters, the keyword and the sort, shows as a "Gợi ý: …" chip in the applied conditions, and lives in the address as `?bo-suu-tap=ban-chay\|hang-moi\|danh-gia-cao\|qua-bieu\|an-vat\|tru-danh` (the old `chi-dan-dia-ly` still works; an unknown or empty collection is ignored). The count sits under the name. On phones the row scrolls sideways; from `md` the chips stretch to share the row (all six fit at 1280px), and on narrower screens the row scrolls, with a faded edge and arrow buttons on the side that still hides chips. **Result bar**: count, sort select, removable chips for the applied conditions ("Xóa tất cả" from 2 chips) and, below `lg`, a "Bộ lọc (n)" button that opens the filters as a bottom sheet (`FilterDrawer`: real dialog, Esc / backdrop closes, Tab stays inside, focus returns, "Xem N sản phẩm" button). **Filters** (left, sticky from `lg`; collapsible groups): region as colour buttons, provinces with a quick search box (the list shows the first 6 provinces plus every ticked one with "Xem thêm N tỉnh" / "Thu gọn"; typing searches all of them; it only lists the provinces of the ticked regions, `provinceOptionsFor`), brands right below it, built the same way (one tick box per brand with its product count, first 6 plus ticked ones, "Xem thêm N thương hiệu" / "Thu gọn", accent-insensitive search; only brands with a product in the ticked regions, `brandOptionsFor`; the shared list is `FilterOptionList`), price with quick levels (under 100.000₫, 100.000–300.000₫, over 300.000₫) plus two number inputs ("Áp dụng khoảng giá"). Price logic is in `src/lib/priceFilter.ts`: `?price=under-100\|100-300\|over-300` or a custom `?price=min:max` in đồng (either side may be empty); old links `100-200` and `over-200` still work; anything else is ignored. **Product cards** (`CatalogProductCard`): big soft-cornered photo that zooms slightly on hover, province with a pin and a small region-coloured tag (below `sm`, in the two-column phone grid, the tag becomes a colour dot next to the pin, a long province name is cut with "…" and two lines are always reserved for the product name, so cards line up; a very long name takes a third line instead of being cut), stars only when the product has reviews, "Chỉ còn N" only when stock is ≤ `LOW_STOCK`, sold-out products get a dimmed photo, a "Hết hàng" label and a disabled button, the "Bán chạy" / "Top n bán chạy" (6 best sellers) or "Mới" badge (**only products the Admin added in the last 30 days**, counted in calendar days of Vietnam time including today, at most 6, newest first; it reads `Product.addedAt`, which only "Thêm sản phẩm" in Admin writes and editing keeps, never `createdAt`; sample products, later `seedBatches` and products saved before the field existed are never "Mới"; a best seller keeps its "Bán chạy" badge instead; logic in `productBadges`, `src/lib/products.ts`), and a compact outline add-to-cart button that fills on hover / focus (always outlined on phones); when the photo is narrow (two columns on a phone) "Top n bán chạy" shows as "Top n" so it does not cover the ♡ button. **Only the header has a search box.** Keyword, collection and filters live in the address (`?q=`, `?bo-suu-tap=`, `?region=`, `?province=`, `?brand=` (all three repeatable), `?price=`, `?sort=`), so F5, Back and shared links keep them. Ticked values inside one group (regions, provinces, brands) are OR, the groups, price, keyword and collection are AND (`matchesBrands` in `src/lib/products.ts`). A province or brand in the address that has no tick box (unknown name, not in the catalogue, or outside the ticked regions) is ignored and removed from the address; changing the regions unticks the provinces and brands that are no longer listed. The brand name on a product page (top line, "Về thương hiệu", "Thông tin sản phẩm") links to `/san-pham?brand=<brand>`. Empty result: a small illustration, "Không tìm thấy sản phẩm phù hợp", a button that drops only the keyword, and "Xóa bộ lọc", which clears the keyword, region, province, brand, price and the chosen suggestion (the "Xóa bộ lọc" in the left column only resets region, province, brand and price; its count and the "Bộ lọc (n)" button count brands too) |
| `/san-pham/[id]` | Product detail: price, stock left ("Hết hàng" disables buying), stars, description, information (the brand name links to `/san-pham?brand=`), quantity, "Thêm vào giỏ hàng", "Mua ngay", ♡ wishlist, related products |
| `/gio-hang` | Cart with a **tick box per product** and "Chọn tất cả": only ticked products are priced and bought, the others stay in the cart. Change quantity (never above the stock), remove, clear all, progress towards free shipping, a short `CHAOBAN` reminder for guests and customers without an order; checkout is blocked while a *ticked* line exceeds the stock |
| `/thanh-toan` | Checkout, **login required** (a guest is sent to `/dang-nhap` and comes back here; the cart is kept; `placeOrder` refuses too). Only the ticked cart products; after the order only those leave the cart; "Mua ngay" on a product page ticks only that product. The customer chooses "Mua cho bản thân" (default address from the account, nothing to retype) or "Mua tặng người thân" (recipient form). 2-level address: province (34, after the 2025 merger) → ward picked from a searchable list (`WardCombobox`). COD or bank transfer with a **VietQR code** (amount and the order's own transfer content filled in; the box updates by itself when the money arrives, see below). Optional free gift wrap. **Mã giảm giá** field (`CHAOBAN` for a first order and the customer's unused loyalty gift codes, each offered by a one-click "Áp dụng" line; shop codes, see below) |
| `/dang-nhap` | Customer login with email and password, or "Đăng nhập bằng Google" (the first Google sign-in creates the account). `?next=/path` returns to that page afterwards (only paths inside the site) |
| `/dang-nhap-quan-tri` | Admin login (see "Admin login"): password checked on the server, Turnstile, increasing wait after wrong passwords. No link points to it from the shop. `?next=` only accepts paths under `/admin` |
| `/dang-ky` | Registration with a Cloudflare Turnstile CAPTCHA, verified on the server (`/api/captcha/verify`). Also reads `?next=` |
| `/tai-khoan` | My account, **one page per section**, the page content uses the full page width like the other pages, in cards (`AccountCard`): purchase history and favourites are one full-width card, the loyalty page is a stack of full-width cards, **Thông tin cá nhân** is two equal cards side by side from `lg` up (profile on the left, default delivery address on the right; stacked below `lg`), and **Đổi mật khẩu** is one narrow card (`max-w-xl`) centred on the page with a centred title. There is **no menu on the account pages**: when logged in, the name in the header is a button (click, not hover) that opens a drop-down with the 5 pages and "Đăng xuất" (`src/components/layout/AccountMenu.tsx`; the list of pages is `src/components/account/accountLinks.ts`), and the open page is highlighted there. A customer with a loyalty tier also gets a ring in the tier colour around the person icon (Kim cương twinkles, not with "reduce motion"), a tier label beside the name (from `sm` up) and, at the top of the drop-down, a link to the loyalty page with the tier and a thin bar to the next one (no bar at Kim cương); without a tier nothing is added. Each page has a small line "Tài khoản của tôi" and a large title with the section name. "Đăng xuất" signs out at once and goes to `/` (no confirmation, never through `/dang-nhap`: `useSignOutToHome` + the flag in `src/lib/signOut.ts`). All pages need a login (a guest is sent to `/dang-nhap` and comes back to the same page). This page is **Thông tin cá nhân**: profile and **default delivery address**. Old links `?tab=orders` / `?tab=wishlist` / `?tab=passport` redirect to the pages below |
| `/tai-khoan/lich-su-mua-hang` | Purchase history: QR code again for transfers not fully paid (for the missing amount), cancel a pending order that has received no money, star rating and comment for each product of a completed order |
| `/tai-khoan/yeu-thich` | **Sản phẩm yêu thích**: the products saved with ♡ (saved per account), shown with the `/san-pham` card (`CatalogProductCard`): two columns on phones, one below 360px |
| `/tai-khoan/khach-hang-than-thiet` | "Khách hàng thân thiết": current tier, total spent, progress to the next tier, the three tiers with their benefits, and the gift codes received (used or not). The old address `/tai-khoan/ho-chieu` redirects here (`next.config.ts`) |
| `/tai-khoan/doi-mat-khau` | Change password. An account without a password (created with Google; `hasPassword()` in `src/lib/password.ts`) does not see this page in the drop-down (`accountLinksFor()`), and opening the address directly sends it to `/tai-khoan` without any message (`AccountShell`). An older account that had a password before linking Google keeps the page |
| `/hop-qua` | "Hộp quà ba miền" (components in `src/components/gift`; the page title is an `sr-only` `h1`, like `/san-pham`, so the box starts right under the menu). **Top**: the same fine-line three-slot box with its lid ajar as on the homepage (`GiftBoxDrawing`); a filled slot shows the real photo of the product (click to change it, × to remove it) and the product drops into the slot (not with "reduce motion"); an empty slot is dashed with the region name. Beside it (under it below `lg`), **chips** for occasion and budget per item (optional; `?dip=` and `?ngan-sach=` pre-select them) and "Gợi ý ngẫu nhiên". The "any" chip ("Dịp nào cũng được" / "Không giới hạn") comes first. Below `md` each chip group is one sideways-scrolling row with faded edges (the chosen chip scrolls into view) and "Gợi ý ngẫu nhiên" is a dice icon beside "Dịp tặng", so the region tabs and the first cards show without scrolling at 390×844. Choosing a criterion fills the box with **one in-stock product per region, only among products matching EVERY chosen criterion** (best seller first). A region with no matching product keeps an **empty slot** marked "Chưa có món" with an explanation under the box (e.g. "Miền Trung chưa có món dưới 100.000₫ hợp dịp “Quà Tết”. Thử đổi ngân sách hoặc dịp tặng."); the box can then be added with the filled slots only. A chip that would leave all three regions empty is disabled ("Chưa có món", `hasAnyMatch`); if that state is still reached (e.g. a direct link such as `?dip=an-vat&ngan-sach=tren-200`), one sentence with "Bỏ ngân sách" / "Bỏ dịp tặng" appears under the box and the main button reads "Chưa có món phù hợp". "Gợi ý ngẫu nhiên" draws only from matching products (trying not to repeat the product already in the slot), or from any in-stock product when no criterion is chosen. **Picking**: one tab per region in the region colours of `/san-pham` (arrow keys work), each saying "Đã chọn" / "Chưa chọn" / "Chưa có món"; the cards are a compact toggle-button version of the product card (`GiftPickCard`; its accessible name switches between "Chọn … vào hộp" and "Bỏ … khỏi hộp"; old price struck through when on sale) with an orange border and a tick on the chosen one. Clicking a card puts the product in its region's slot; clicking the chosen card again removes it and the slot stays empty (an auto-filled product is not replaced). With criteria, a tab lists only matching products (plus the one in the slot), with a "Xem tất cả món miền này (N)" button; the other products then have a dimmed photo and "Ngoài ngân sách" / "Không thuộc dịp này", and can still be picked. **Summary**: from `lg` a sticky panel on the right (three items, total, free-shipping bar, "Thêm hộp quà vào giỏ"); below `lg` the free-shipping bar, total, three thumbnails and the button sit in a bar fixed to the bottom of the screen, and the item details stay under the list. Adding the box goes straight to the cart. Logic in `src/lib/giftBox.ts` |
| `/tra-cuu-don-hang` | Order lookup without login: order code + phone number. Reads `?ma=` to pre-fill the order code (saved or shared links) |
| `/thong-tin/[slug]` | Help and policy pages (content in `src/data/infoPages.ts`): buying guide, payment, FAQ, shipping, returns, privacy and terms |
| `/admin` | Admin dashboard: 5 stat cards (`AdminStatCards`): **Doanh thu** is the wide main card (the big number is the revenue of the **last 30 days**, marked with a small "30 ngày qua" label, with the change against the 30 days before, a 14-day sparkline and "Tổng từ trước tới nay" = all-time revenue of completed orders), **Đơn hàng** (same: big number = orders placed in the last 30 days, every order counted including cancelled ones, same comparison and sparkline, plus the all-time total and the number of cancelled orders), **Chờ thanh toán** (amber, with a pulsing dot and "Cần xác nhận" when there are unpaid transfers; the dot stops under `prefers-reduced-motion`), whose card opens the orders page with `?thanh-toan=chua-thanh-toan`, **Sản phẩm**, **Người dùng**; the cards with a link are clickable as a whole. The change is "Tăng/Giảm N%", or "Kỳ đầu tiên có …" when the previous period is 0. Logic: `trendSummary`, `periodChange` in `src/lib/stats.ts`. **Revenue chart** by day (30 days) / week (12) / quarter (8) / year (completed orders, by order date): four summary tiles (total, orders, average per order, best day/week/quarter/year), gradient bars (the current period is darker; bars grow up when the page opens), a dashed "Kỳ trước" line of the previous window of the same length (toggle; not available for "Năm"), a faint stub on days without revenue, a tooltip on hover / touch / ← →, and an illustration with a sentence when there is no revenue (`revenueSeries(…, back)` in `src/lib/stats.ts`); two "shelf" panels side by side, **Sản phẩm hết hàng** (stock ≤ 0, by name) and **Sản phẩm sắp hết hàng** (1..`LOW_STOCK` left, fewest first, with a small stock gauge), each row with photo, region, province and an "Nhập thêm" link to the edit page, scrolling after 6 rows; **Đơn theo trạng thái** is a hand-drawn SVG donut (total in the middle, one colour per status from `orderStatusColors` in `src/lib/orders.ts`) with a legend of dot, name, count and percent; "Chờ xác nhận" shows a "Cần xử lý" tag when above 0; hovering or focusing a segment / legend row highlights both, and clicking opens `/admin/don-hang` already filtered by that status (`?trang-thai=…`); no orders = grey ring and "Chưa có đơn hàng" (`statusShares`). **Bán chạy nhất** (top 5, `topSellers`): rank medal (gold / silver / bronze with the digit), photo, name (link to the edit page), region chip, a proportional bar under the name, and a fixed-width right column with "N đã bán" and the product's revenue (completed orders). **Tồn kho nhiều nhất** (top 10 by stock; ties: higher stock value first, then name): bars in the site palette (stock = turmeric to terracotta, sold = light coffee), 3 summary tiles with icons, a "Chưa có lượt bán" tag on products with no sale and, when any, a hint with a "Tạo mã giảm giá" link to `/admin/ma-giam-gia`; the stock and value columns have a fixed width so they line up. The three panels use the same card style and icon heading (`AdminSectionHeader`); the first two sit side by side from `lg` with equal height, the stock panel takes a full row. Recent orders |
| `/admin/san-pham` | Admin: product list with stock, delete. A row of filter chips above the table ("Tất cả" and "Miền Bắc / Trung / Nam", each with its product count) and, once a region is chosen, a province select listing that region's provinces (with counts). The region of a product is decided **by its province of origin** (`regionOfProduct` in `src/lib/products.ts`, using `provincesByRegion` in `src/data/provinces.ts`, not the product's `region` field); a product whose province belongs to no region only shows under "Tất cả". The choice lives in the URL like on `/admin/don-hang`: `?mien=bac\|trung\|nam&tinh=<province>` (unknown values are ignored; changing the region resets the province); no match shows "Không có sản phẩm nào phù hợp" with a "Xóa bộ lọc" button. A search box above the chips (`?q=`, with a × button) matches the **name, province / origin and brand**, ignoring case and accents ("banh pia" finds "Bánh pía"; `matchesAdminProductSearch` in `src/lib/search.ts`) and combines with the region and province filters; the numbers on the chips and in the province select count the products matching the typed text, and a province with no match is greyed out and cannot be picked; "Xóa bộ lọc" clears the text as well; the "x/60 sản phẩm" line follows the result. There is no sorting or pagination on this page yet |
| `/admin/san-pham/them` | Admin: add a product. The province must belong to the chosen region |
| `/admin/san-pham/[id]/sua` | Admin: edit a product (same region / province rule). The stock is written only when the Admin changes the stock field; otherwise the current stock is kept, so an order placed meanwhile in another tab is not undone (the form says so when the stock has changed) |
| `/admin/don-hang` | Admin: orders — details, change status ("Đã hủy" returns the goods to stock; "Hoàn thành" and "Đã hủy" are final, and a "Đang giao" order cannot go back to "Chờ xác nhận" / "Đã xác nhận": `statusChangeProblem` in `src/lib/orders.ts`; a bank-transfer order not fully paid cannot go to "Đang giao" or "Hoàn thành", the page says "Đơn chưa thanh toán đủ. Hãy xác nhận thanh toán trước khi giao hàng." and the Admin confirms the payment by hand first: `orderStatusProblem`; COD orders are not affected), "Xác nhận đã nhận tiền" for bank transfers not fully paid (the manual fallback; not for cancelled orders), delete. Opening the page asks the server about the 50 newest orders with a transfer content; a row shows the amount received and still missing, an overpayment to return, or "Cần hoàn tiền" when money arrived for a cancelled order. A row of filter chips above the table ("Tất cả" and one chip per status with its count, plus "Chờ thanh toán" = bank transfers not yet fully paid, cancelled orders not counted); the filter lives in the URL like the one on `/san-pham` (`history.replaceState`): `?trang-thai=cho-xac-nhan\|da-xac-nhan\|dang-giao\|hoan-thanh\|da-huy`, `?thanh-toan=chua-thanh-toan` and `?khach=<user id>` (orders of one customer, shown as a removable chip; all can be combined); an unknown value or none shows everything. The dashboard donut, its legend and the "Chờ thanh toán" card link here with these parameters (`adminOrdersUrl`, `orderStatusFromSlug` in `src/lib/orders.ts`) |
| `/admin/thong-ke` | Admin statistics, synced with the dashboard (same cards, `AdminSectionHeader`, `DonutChart`, `Sparkline`, medals, turmeric to terracotta palette; all hand-drawn SVG, no chart library). **Period filter** (7 / 30 / 90 days / Tất cả) as a segmented control, sticky at the top from `md` up, with the viewed date range and the previous period of the same length; kept in the URL as `?ky=7\|30\|90\|tat-ca` via `history.replaceState` (anything else = 30 days). Everything below follows it, by the Vietnam-time order date. **4 summary cards** (Doanh số, Số đơn, Sản phẩm đã bán, Giá trị trung bình mỗi đơn; every order but cancelled ones) with an icon, change against the previous period ("Tăng/Giảm N%") and a sparkline; "Tất cả" has no comparison and says why. **Sản phẩm bán chạy** (top 10, same card as "Bán chạy nhất" on the dashboard). **Đã bán theo miền**: donut of Bắc / Trung / Nam with quantity, percent and revenue. **Tỉnh bán chạy**: a grid of the 34 provinces (no geographic map) in three groups Bắc / Trung / Nam (`provincesByRegion` in `src/data/provinces.ts`), shaded in 5 steps by revenue (light turmeric to dark terracotta, legend included), unsold provinces grey with a dashed border, a tooltip (full name, revenue, quantity) on hover / focus, keyboard: Tab into the grid then arrow keys; next to it a "N/34" progress ring and the top 10 provinces by revenue; the long explanation sits behind the "i" button. Completed orders only; the **product's province of origin**, not the buyer's; revenue = price × quantity without shipping or order discount; products deleted from the shop go under "Không rõ xuất xứ" (not on the grid). **Khách hàng mua nhiều nhất** (top 10, completed orders, total paid; ties by orders, then name): rank medal, initial avatar, spend bar, orders / products / last purchase; the name opens `/admin/don-hang?khach=<id>` (that page filters by customer and shows a removable chip). **Chi tiết theo sản phẩm**: photo and region chip, small bars in "Đã bán" and "Doanh thu", sticky header row, light zebra rows, a name search (accent-insensitive, with a clear button), click a header to sort (applied to the whole list before the 10-row cut; the "Xem thêm N sản phẩm" state is kept), and "Tải CSV" (UTF-8 with BOM for Excel, exactly the filtered and sorted rows, file name with the date range). Logic: `salesOverview`, `periodSeries`, `regionBreakdown`, `provinceSales`, `provinceGrid`, `topSellers`, `customerStats`, `topCustomers` in `src/lib/stats.ts`; CSV in `src/lib/csv.ts` |
| `/admin/nguoi-dung` | Admin: customer accounts — view, delete (there are no roles any more). Two extra columns, **"Số đơn hoàn thành"** and **"Tổng chi tiêu"** (all completed orders, not filtered by date), sortable by clicking the header together with "Ngày tạo" (same header component as the stats table, `SortableTh`); a "Hạng Bạc / Vàng / Kim cương" label next to the name shows the loyalty tier; the top 3 customers by spending get a small "Top 1/2/3" badge next to their name (same ranking as the stats page, only customers with at least one completed order). Logic: `customerStats`, `topCustomers` in `src/lib/stats.ts` |
| `/admin/ma-giam-gia` | Admin: discount codes — create a code (percent, whole numbers only, with optional cap, fixed amount, or free shipping; optional minimum subtotal and total number of uses), see how many orders used it, turn off, delete. The system codes (`HANGBAC`, `HANGVANG`, `HANGKIMCUONG` and `CHAOBAN`) are listed read-only with their usage count and cannot be created again; the retired names `HANHTRINH50` and `HOCHIEU50` cannot be created either |
| `/api/captcha/verify` | Route Handler (server): verifies a Turnstile token with Cloudflare `siteverify` using the secret key |
| `/api/admin/login`, `/api/admin/logout`, `/api/admin/session` | Route Handlers (server): admin login, logout, and "is this browser's admin session valid?" |

Unknown pages and unknown products show a Vietnamese "Lỗi 404" message.

## How the data works (localStorage)

| Key | Content | First visit |
| --- | --- | --- |
| `tuantustore-products` | all products | the 60 specialties (20 per region) of `src/data/initialData.ts` and `src/data/moreProducts.ts` |
| `tuantustore-users` | customer accounts (no admin, no roles) | `[]` |
| `tuantustore-current-user` | id of the logged-in user | — (guest) |
| `tuantustore-cart` | cart: product id + quantity | `[]` |
| `tuantustore-orders` | all orders | `[]` |
| `tuantustore-order-seq` | last order number used | `0` |
| `tuantustore-seed-batches` | groups of products added after the first version that this browser already received | `["ca-mau", "ba-mien-60", "du-34-tinh", "dau-tay-da-lat"]` |
| `tuantustore-reviews` | product reviews (stars + comment) | `[]` (no sample reviews) |
| `tuantustore-wishlists` | wishlist per account: `{ userId: [productId, …] }` | — (created at the first ♡) |
| `tuantustore-product-views` | `{ productId: number of detail-page views }` in this browser (breaks ties in "Sản phẩm bán chạy" while nothing has been sold) | — (created at the first product view) |
| `tuantustore-recently-viewed` | ids of the products this browser opened last (shown in "Đã xem gần đây") | — (not created until a product is opened) |
| `tuantustore-migrations` | ids of the one-time clean-ups this browser already ran, e.g. `remove-legacy-admin` (removes the old sample admin account `admin@tuantustore.vn` and every `role` field) `remove-contact-requests` (deletes the old key `tuantustore-contact-requests` left by the removed Liên hệ page), `remove-music-state` (deletes the old key `tuantustore-music` left by the removed background music player), `remove-snow-choice` (deletes the old key `tuantustore-snow`), `products-added-at` (writes `addedAt: null` on every product saved before that field existed, so none of them shows as "Mới") and `replace-<id>` for the 6 replaced products (see below); see `runMigrations` in `src/lib/storage.ts` | written on the first visit |
| `tuantustore-coupons` | discount codes created by the Admin at `/admin/ma-giam-gia` (system codes such as `CHAOBAN` and the tier codes are not stored) | `[]` |
| `tuantustore-recent-searches` | the last 5 keywords searched in the header search box, newest first (shown as "Tìm gần đây") | — (created at the first search) |

- **Blocked or full storage:** the site still opens, shows the sample products and one notice line at the top; every action that
  needs saving fails with a message (`canSaveData` in `src/lib/storage.ts`).
- **First visit:** a key that does not exist yet is filled with its default value. A key that already has data is
  **never overwritten**, so refreshing the page keeps every change (new products, accounts, orders…).
- **Products added in a later version** (the 5 specialties of Cà Mau): a browser that already had a product list
  receives them **once**, added at the end of its list. Nothing it saved is changed, a product with the same id is not
  added twice, and a product the Admin deletes afterwards does not come back (see `addNewSeedBatches` in `src/lib/storage.ts`).
- **Replaced sample products (November 2026, so that all 34 provinces have a product, still 20 per region):** Nước mắm Cát Hải →
  Bánh gai Ninh Giang, Bánh cốm → Vải thiều sấy Lục Ngạn (Bắc Ninh), Trà sen Tây Hồ → Bưởi Đoan Hùng (Phú Thọ), Bánh đa nem làng
  Chều → Thảo quả Lai Châu (Lai Châu), Nước mắm Nam Ô → Cam Vinh (Nghệ An); then Trà atiso Đà Lạt → Dâu tây sấy dẻo Đà Lạt (same
  province, because Wikimedia Commons has no photo of artichoke tea). A browser that saved the old list receives the new
  products once (seed batches `du-34-tinh`, `dau-tay-da-lat`); the one-time steps `replace-<old id>` then remove an old product **only if the Admin
  never edited it** (name, price, photo and brand still the sample values) and take its id out of the cart, the wishlists,
  "recently viewed" and the view counts. An old product the Admin edited is kept (the shop then has more than 60 products); the
  photos of the replaced products stay in `public/images` for that case. Old orders
  keep their own copy of the product. The new products keep the old ones' creation dates, so "Mới nhất" keeps its order.
  Bưởi Đoan Hùng and Cam Vinh are fresh seasonal fruit (the only exceptions to "dried or sealed, keeps at least 2 weeks at room
  temperature"); their storage text says so (oranges: about 1 week at room temperature, about 3 weeks in the fridge).
- **Updating the sample products later** (real brands, real photos, a corrected description): a browser that already saved
  the old sample values gets the new ones, but only for a field that **still equals the old sample value**. A field the Admin
  edited is never changed. The rules are listed in `src/data/seedUpdates.ts` and applied by `applySeedUpdates` in `src/lib/storage.ts`.
- **Start again from zero:** in the browser developer tools → Application → Local Storage, delete the keys that
  start with `tuantustore-`, then reload the page.
- **"Ghi nhớ đăng nhập"** ticked: the login is kept in `localStorage` (stays after closing the browser).
  Unticked: it is kept in `sessionStorage` (only for that browser tab).
- **Order codes** are `TT-000001`, `TT-000002`, … The sequence never goes back, so a deleted order's code is not reused.
- **Each order keeps a copy of the product name and price**, so editing or deleting a product later never changes an old order.
- The data belongs to **one browser**: another browser or device starts with its own default data.

### Code structure

```
src/
├── app/                 the pages (App Router). Each page.tsx is a small server component
├── components/          the user interface, grouped by page (home, products, cart, admin…)
├── context/
│   └── StoreContext.tsx the ONE place that holds the data and saves it to localStorage
├── data/
│   ├── initialData.ts   the first products, Cà Mau included (no sample accounts)
│   ├── moreProducts.ts  the products added in November 2026 (seed batch "ba-mien-60") and the replacements (seed batches "du-34-tinh", "dau-tay-da-lat"), so each region has 20
│   ├── brands.ts        what each brand is (kind, place, short introduction)
│   ├── provinces.ts     the 34 provinces after the 2025 merger, old names → new names
│   ├── contact.ts       the shop's phone, Zalo, email, Facebook and opening hours (shown in the footer, `id="lien-he"`, and on the order lookup and help pages). There is no contact page: `/lien-he` redirects to `/#lien-he`
│   ├── infoPages.ts     the text of the help and policy pages (`/thong-tin/[slug]`)
│   ├── occasions.ts     the gift occasions (Quà Tết, Biếu ông bà/bố mẹ…) used by the gift box and the product pages
│   ├── vietnamMap.ts    the generated map shapes and islands of "Hành trình ba miền" (do not edit by hand)
│   ├── payment.ts       the bank account of the QR code (read from environment variables)
│   ├── seedUpdates.ts   changes to sample products that were already saved in a browser
│   └── wards/           one JSON file of Xã / Phường / Đặc khu per province, loaded only when that province is picked
├── hooks/               small React hooks (payment check, modal dialog, reduced motion, voice search)
├── lib/                 small helper functions without React (validation, prices, order codes, storage…)
├── proxy.ts             refuses /admin/* without a valid admin session cookie
└── types/index.ts       the data types: Product, User, CartItem, Order…
```

How a change flows, e.g. "Thêm vào giỏ":

1. The button calls `addToCart()` from `useStore()`.
2. `StoreContext` builds the new cart, saves it to `localStorage`, then updates the React state.
3. Every component that shows the cart (header badge, cart page, checkout) re-renders with the new data.

Pages first render a short "Đang tải…" state (on the server and on the first browser render), then show the data
read from `localStorage`. This avoids hydration errors, because the server has no `localStorage`.

## Notes and limitations

- **Brands** are real brands / labels, written from public information (sources in "Brand sources" below). `src/data/brands.ts` says what
  each one is; which products a brand makes comes from the product list. In the Cà Mau products the "brand" is the
  **collective trademark of the place** (e.g. "Mật ong U Minh Hạ"), not one company. Đặc sản 3 Miền is a student project, **not** a
  dealer of these brands, and the prices and packs are sample values. Admin can only choose a brand from this list.
  For the products added in November 2026 the "brand" is a **geographical indication**, a **craft village / traditional trade**
  of the place, or **"Đặc sản địa phương"** (a known local product that is neither a craft village nor a checked geographical
  indication). No company names were made up. A brand is marked "Chỉ dẫn địa lý" only when the indication covers the kind of
  goods sold (14 products in the catalogue, public sources below): dried longan therefore carries the **"Nhãn hiệu chứng nhận"**
  (certification mark) "Long nhãn Hưng Yên", while "Gạo tám Điện Biên" (the indication covers the IR64 and Bắc thơm số 7 rice
  only) and dried Ninh Thuận grapes (granted for the fruit) are "Đặc sản địa phương". Browsers that saved the old brand name
  of the dried longan ("Nhãn lồng Hưng Yên") get the new one unless the Admin changed it.
- Prices and packs are sample values for this project, not checked market prices.
- **Provinces after the 2025 merger.** "Xuất xứ" is one of the 34 provinces of `src/data/provinces.ts` (Admin picks it from a
  list); smaller places (Năm Căn, Rạch Gốc, U Minh…) are part of the product name, e.g. "Bánh pía Sóc Trăng" comes from "Cần Thơ".
  Old province names still typed somewhere ("Bến Tre", "Kiên Giang"…) are mapped to the new ones, so the province filter
  and the statistics group them correctly. Browsers that saved the old origins get the new ones once.
- **Addresses** have 2 levels: province → ward ("Xã / Phường / Đặc khu"). The ward is a searchable select (`WardCombobox`, accent-insensitive)
  that stays disabled until a province is chosen and lists only that province's units. The 3,321 units of the 34 provinces are static JSON,
  one file per province in `src/data/wards/`, loaded with a dynamic `import()` only when that province is picked (`src/lib/wards.ts`).
  Source: `ThangLeQuoc/vietnamese-provinces-database` v5.2.0 (MIT, built from the General Statistics Office list; includes the 22 communes
  that became wards in 2026), cross-checked against `tranngocminhhieu/vietnamadminunits` (MIT); see `src/data/wards/NOTICE` and regenerate
  with `node scripts/build-wards.mjs` (it stops if the result disagrees with the second source). Spelling uses the modern tone placement
  ("Hòa", like the province names). A hand-typed ward saved before is selected automatically when it matches the list (ignoring accents, case and
  the Xã/Phường prefix), otherwise the customer must pick again when editing the address; a saved address can still be used to place an order.
  Old orders keep their ward and district.
- **Stock** starts at 50 for every product. Placing an order takes the goods out of stock; cancelling ("Đã hủy", only for orders
  not shipped yet) or deleting an order that was not shipped puts them back. If the order cannot be saved after the stock was
  changed, the stock is put back and an error is shown (`saveStockAndOrders` in `StoreContext`). A product at 0 shows "Hết hàng" and cannot be added
  to the cart. ⚠️ The stock lives in the browser like everything else: real stock needs a backend that updates it in a transaction.
- **Customers cancel** their own order only while it is "Chờ xác nhận" and no money has been received for it, not even part
  (`customerCanCancel` in `src/lib/orders.ts`). For a bank-transfer order with a transfer content the server is asked right
  before cancelling (`paymentRefBeforeCancel`, `CancelOrderButton`): money found (full or part) is written to the order and the
  order is not cancelled ("Đơn đã nhận tiền nên không thể tự hủy, vui lòng liên hệ cửa hàng"); no answer (network error, 503)
  also means no cancellation, with "try again later". COD orders and old orders without a transfer content cancel as before.
  Cancelling is possible from
  "Lịch sử mua hàng" or from the order lookup (code + phone). Once the shop confirms it, only the Admin can cancel it. The goods go
  back to stock, a coupon used on it can be used again, and the Admin sees "Khách tự hủy" (`Order.cancelledByCustomer`).
- **Bank transfer:** the QR code follows the VietQR standard, so banking apps fill in the amount and the transfer content.
  Payment states are "Chờ thanh toán", "Thanh toán một phần" and "Đã thanh toán"; the rules are in `src/lib/payments.ts`
  (see "Small backend" above). An order whose total is 0₫ has nothing to transfer: it is saved as "Đã thanh toán" and shows
  no QR code (`vietQrPayload` refuses an amount ≤ 0).
- **CAPTCHA limitation:** the Turnstile token is verified on the server, but the account itself is still created in `localStorage`,
  so a determined bot could skip the check. With a backend, the registration API must verify the token itself.
- **Voice search** (microphone button inside the header search box, `src/hooks/useVoiceSearch.ts`): uses the browser's own Web
  Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, language `vi-VN`), no library. Works in Chrome, Edge and Safari; in
  browsers without it (Firefox) the button is not shown. The words appear in the box while the customer speaks; when they stop, the
  final text stays in the box and the suggestions open as if typed (no automatic page change; Enter shows all results). Pressing
  the button again, Esc, or silence stops listening; leaving the page cancels it. Short messages under the box: microphone not
  allowed, nothing heard, network error. **Privacy:** speech is not processed by this site, but Chrome sends the audio to Google's
  speech recognition servers to turn it into text (other browsers may use their vendor's servers too), and it needs microphone
  permission.
- **Wishlist** is saved per account (in this browser): a guest pressing ♡ is sent to the login page and back.
- The photo of "Mật ong rừng U Minh Hạ" shows a bottle of honey in general (no free photo of U Minh honey was found), and
  the photo of "Kẹo dừa" shows cocoa coconut candy from Bến Tre. Replace them in Admin → Sản phẩm when you have your own photos.
- "Khô cá bổi" is dried **cá bổi (cá sặc rằn)**, a freshwater fish farmed around U Minh, not a sea fish.
- Product photos must be files inside `public/images` (there is no upload). The Admin form checks that the photo exists.
- Passwords are plain text in `localStorage` (see the warning in "Demo accounts and passwords"). That simplicity is what lets
  login work on `localhost`, on plain `http://` LAN addresses and on `https://` alike.
- Because the data is only in the browser, an unknown product address shows the 404 message with HTTP status 200.
- Shipping fee is 30.000₫, free when the subtotal reaches 300.000₫. Both values are in `src/lib/cart.ts`; the homepage promise strip, cart,
  checkout and help pages read them from there. Each order stores its own shipping fee and discount, so changing these values
  never changes an old order (orders saved when every order got a fixed 20.000₫ discount keep it). There is **no automatic
  discount**: without a discount code the order gets 0₫ off and no "Giảm giá" line. A discount never exceeds the subtotal
  (`calculateTotals` caps it and shows the amount actually taken off), so the total is never negative.
- **Buying requires an account.** Browsing and adding to the cart work for guests (the cart is saved in the browser and survives the login);
  `/thanh-toan` and `placeOrder` need a logged-in customer, so every new order has a `userId`. Orders saved before this rule
  (guest orders) and orders of deleted accounts have `userId: null` and show as "Khách vãng lai" in Admin.
- Order lookup only finds orders saved in the same browser (orders are not stored on a server).
- **Reviews** can only be written by a logged-in customer who has a **completed** order containing that product (one review
  per customer per product; writing again replaces it). The author or an Admin can delete a review. There are no sample
  reviews: products show five empty stars and "Chưa có đánh giá" until someone reviews them. "Đã bán" counts the quantities in
  real orders, without cancelled orders.
- **Occasions** ("Dịp tặng": Quà Tết, Biếu ông bà/bố mẹ, Ăn vặt, Cho gian bếp) are listed in `src/data/occasions.ts`; each product
  has a list of them (`Product.occasions`). They are the shop's suggestions and can be changed in the Admin product form.
- **Câu chuyện sản phẩm** (how to enjoy, storage, best season) is `Product.story`. "Mùa ngon nhất" is only filled in for products
  with a well-known season; an empty field is not shown. Browsers that saved the products before these fields existed receive
  them once; a product the Admin has saved keeps what the Admin wrote (see `applySeedUpdates`).
- **Khách hàng thân thiết** (loyalty tiers, rules in `src/lib/loyalty.ts`). The total is what the customer actually paid
  (`Order.total`, shipping fee included) over their **completed** orders; cancelled and unfinished orders do not count. Nothing is
  stored: the tier is computed from the orders, so deleting a completed order in Admin can lower it.

  | Tier | Total from | Gift code | Discount |
  |---|---|---|---|
  | Bạc | 1.000.000₫ | `HANGBAC` | 30.000₫ |
  | Vàng | 3.600.000₫ | `HANGVANG` | 10% of the subtotal, at most 150.000₫ |
  | Kim cương | 8.000.000₫ | `HANGKIMCUONG` | 15% of the subtotal, at most 300.000₫ |

  Every tier reached gives its code (one big order can give several). Only that customer's reached tiers work, once per account;
  a cancelled order gives the code back. They are discount codes checked and priced by `applyCodes` like every other code.
- **Retired:** the former "Hành trình đặc sản" (province stamps) and its code `HANHTRINH50` / `HOCHIEU50` were removed. The code
  no longer works; old orders still show its name. Stamps were never stored, so no data migration was needed.
- **Discount codes from the shop** (`/admin/ma-giam-gia`, stored under `tuantustore-coupons`, none by default) follow the same
  rules: the customer must be logged in, each customer uses each code once, a cancelled order gives it back. One order takes at
  most one discount code (loyalty gift codes and `CHAOBAN` count as one) plus one free-shipping code (`Order.shippingCoupon`).
  A free-shipping code is refused while the subtotal already ships free (from 300.000₫), so the use is not wasted; its minimum
  subtotal must therefore be below that. The percent is a whole number typed with digits only; the total number of uses is a whole number that may use dots between
  thousands (`1.000`), while decimals such as `2,5` or `2.5` are refused.
- **`CHAOBAN`** (welcome code, defined in `src/lib/coupons.ts`, not stored with the shop codes): 20.000₫ off
  (capped at the subtotal) for an account with no order except cancelled ones, so a cancelled first order gives it back. Checkout
  shows "Đơn đầu tiên của bạn? Dùng mã CHAOBAN giảm 20.000₫" with an "Áp dụng" button while the customer is eligible and has no
  discount code yet; `placeOrder` checks it again through `applyCodes`. The Admin cannot create a code named `CHAOBAN`, `HANGBAC`, `HANGVANG`, `HANGKIMCUONG`, `HANHTRINH50` or `HOCHIEU50`.
- The help and policy pages are sample policies for this student project, and each page says so.

## Troubleshooting

- **A phone cannot open the page:** check that both devices use the same Wi-Fi, that you typed the **current** Network address
  of the terminal, and that the computer's firewall allows Node.js. Some campus or public Wi-Fi networks stop devices from
  reaching each other — a phone hotspot or a home router usually works.

## Name and logo

The shop is called **"Đặc sản 3 Miền"** (the repository, the npm package and the `tuantustore-…` localStorage keys
keep the old internal name, so saved data and logins keep working).

Logo (design supplied by the shop owner): a wine-red bowl whose steam curls into the number 3, a pair of chopsticks and a gold
conical hat. The symbol, with the background removed (a transparent picture in two colours, wine red and gold), is
`public/brand/mark.webp`; the favicon and the iOS icon are
`src/app/icon.png` and `src/app/apple-icon.png` (the symbol on a cream square). The words "ĐẶC SẢN 3 MIỀN" next to the symbol are
real text in the serif font Lora (loaded in `src/app/layout.tsx`), in the colours of the logo (wine red and gold), so they stay
sharp at any size. The footer adds the line "TINH HOA ẨM THỰC VIỆT". The site uses the `Logo` component
(`src/components/brand/Logo.tsx`). The pictures are bitmaps (not vectors): sharp up to about 3× the size shown on the site; for
print, ask the designer for a vector or a larger file.

## Brand sources

Sources for the brand introductions in `src/data/brands.ts` (public articles, checked in November 2026; they may change):

- Cà Mau collective trademarks (honey, dried bổi fish, dried shrimp, crab): Nhân Dân, "Cà Mau có 14 sản phẩm được bảo hộ" —
  https://nhandan.vn/ca-mau-co-14-san-pham-duoc-bao-ho-post731394.html
- Dried bổi fish ("Khô cá bổi U Minh", owner: Hội Nông dân huyện Trần Văn Thời): Thương hiệu & Công luận —
  https://thuonghieucongluan.com.vn/agribank-dong-hanh-ho-tro-phat-trien-dac-san-kho-ca-boi-tinh-ca-mau-a234654.html
- Ba khía (heritage decision 4612/QĐ-BVHTTDL, 20/12/2019): Báo Quốc tế —
  https://baoquocte.vn/muoi-ba-khia-ca-mau-tu-mon-an-dan-da-den-di-san-van-hoa-phi-vat-the-quoc-gia-322686.html
- Tân Huê Viên: https://tapchicongthuong.vn/banh-pia-tan-hue-vien---tinh-yeu-voi-que-me-soc-trang-66731.htm
- Bà Liễu Mẹ (OCOP Đà Nẵng): https://danangfantasticity.com/natural/banh-kho-me-ba-lieu-me-san-pham-ocop-da-nang
- Hồng Lam: https://mia.vn/cam-nang-du-lich/top-hang-banh-com-noi-tieng-18814
- Kẹo dừa Cô Hai Tỏ: https://mytour.vn/vi/blog/bai-viet/keo-dua-co-hai-to-mon-ngon-dac-san-hap-dan.html
- Geographical indications of the November 2026 products (Mộc Châu, Mèo Vạc, Trùng Khánh, Lạng Sơn, Văn Yên,
  Hạ Long, Phan Thiết, Bình Phước, Hòa Lộc): Wikipedia tiếng Việt, "Danh sách chỉ dẫn địa lý ở Việt Nam" —
  https://vi.wikipedia.org/wiki/Danh_s%C3%A1ch_ch%E1%BB%89_d%E1%BA%ABn_%C4%91%E1%BB%8Ba_l%C3%BD_%E1%BB%9F_Vi%E1%BB%87t_Nam
- Long nhãn Hưng Yên (certification mark granted in 2020): VnBusiness —
  https://vnbusiness.vn/htx-o-tan-hung-hai-qua-ngot-nho-so-huu-tri-tue.html; the "Hưng Yên" geographical indication is for the
  fresh fruit: Nhân Dân — https://nhandan.vn/mo-rong-chi-dan-dia-ly-nhan-long-hung-yen-post1000016.html
- Điện Biên rice (varieties covered by the geographical indication): Báo Điện Biên Phủ —
  https://en.baodienbienphu.com.vn/kinh-te/maximizing-effectiveness-of-dien-bien-rice-geographical-indication-X7UJjQavR.html
- Hạt tiêu Chư Sê: Bộ Công Thương — https://moit.gov.vn/tu-hao-hang-viet-nam/bao-ho-chi-dan-dia-ly-chu-se-cho-san-pham-hat-tieu.html
- Tỏi Lý Sơn (certificate no. 00081, 2020): VnExpress — https://vnexpress.net/toi-ly-son-co-chi-dan-dia-ly-4123238.html
- Chỉ dẫn địa lý "Tân Cương": https://vov.vn/kinh-te/tang-cuong-bao-ve-thuong-hieu-che-tan-cuong-post1140083.vov
- Khải Hoàn: https://vinpearl.com/vi/tong-hop-cac-nha-thung-nuoc-mam-phu-quoc-noi-tieng-nhat
- Trung Nguyên: https://en.wikipedia.org/wiki/Trung_Nguy%C3%AAn
- Bánh gai Ninh Giang: Báo Hải Phòng — https://news.baohaiphong.vn/print/155772.html; Vietnam+ —
  https://en.vietnamplus.vn/specialities-of-hai-duong-post196185.vnp
- Vải thiều Lục Ngạn (geographical indication 2008, protected in Japan 2021): Tuổi Trẻ —
  https://tuoitre.vn/vai-thieu-luc-ngan-duoc-nhat-ban-cap-bang-bao-ho-chi-dan-dia-ly-20210316202354705.htm
- Bưởi Đoan Hùng (geographical indication 2006): Bộ Công Thương —
  https://moit.gov.vn/tin-tuc/xuc-tien-thuong-mai/bao-ve-va-phat-trien-thuong-hieu-buoi-dac-san-doan-hung-.html
- Thảo quả Lai Châu: Báo Pháp luật —
  https://doanhnhan.baophapluat.vn/kham-pha-san-vat-mien-bac-viet-nam-mien-dong-binh-lu-hat-doi-rung-thao-qua-lai-chau-47291.html;
  Báo Lai Châu — https://baolaichau.vn/kinh-te/am-no-nho-thao-qua
- Cam Vinh (geographical indication no. 00012, 2007; area extended 2019): Nông nghiệp và Môi trường —
  https://nongnghiepmoitruong.vn/mo-rong-khu-vuc-dia-ly-trong-cam-vinh-d252262.html
- Dâu tây Đà Lạt (greenhouse strawberry farms, season November–April): Thương hiệu & Công luận —
  https://thuonghieucongluan.com.vn/lam-dong-hieu-qua-tu-mo-hinh-trong-dau-tay-tren-gian-gan-voi-du-lich-trai-nghiem-tai-da-lat-a311913.html;
  sample price of dried strawberries (335.000–360.000₫ per 500 g): Nông sản Dũng Hà — https://nongsandungha.com/thuc-pham/dau-tay-da-lat
