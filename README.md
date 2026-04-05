# BJ's Coupon Clipper

A bookmarklet that clips all available digital coupons on [bjs.com/myCoupons](https://www.bjs.com/myCoupons) with one click. Works on PC and Android.

Instead of manually clicking "Clip" on dozens (or hundreds) of coupons one at a time, run this bookmarklet and it handles everything automatically — scrolling to load all coupons, then clipping each one with a short delay between clicks.

## Files

| File | Purpose |
|---|---|
| `index.html` | Install page — open this in a browser to install the bookmarklet (drag-to-bookmark or copy for Android) |
| `bookmarklet.js` | Full annotated source code for reference and editing |

## Installation

### PC (Chrome, Edge, Firefox)

1. Open `index.html` in your browser
2. Make sure your **bookmarks bar is visible** (Ctrl+Shift+B in Chrome/Edge)
3. **Drag** the red "Clip BJ's Coupons" button up to your bookmarks bar
   - Alternatively: right-click the button and select "Bookmark this link"
4. You should now see "Clip BJ's Coupons" in your bookmarks bar — that's it

### Android (Chrome)

Android doesn't support drag-to-install, so setup takes a few extra steps:

1. Open `index.html` in Chrome (or visit wherever you're hosting it)
2. Tap the **"Copy Bookmarklet Code"** button — the code is now on your clipboard
3. **Bookmark any page** — tap the star icon or go to the Chrome menu and tap "Bookmark"
4. **Edit the bookmark** you just created:
   - Open Chrome menu (three dots) > Bookmarks
   - Long-press the bookmark you just saved > Edit
   - Change the **Name** to something short like `BJs Clip`
   - **Delete everything** in the URL field
   - Long-press the URL field and **Paste** the copied code
   - Save the bookmark
5. **Important:** After pasting, verify the URL starts with `javascript:`. Android Chrome sometimes strips this prefix — if it's missing, tap into the URL field and type `javascript:` at the very beginning

## How to Use

### On PC

1. Go to [bjs.com/myCoupons](https://www.bjs.com/myCoupons) in your browser
2. Log in to your BJ's account if prompted
3. Make sure you're on the **"Available"** coupons tab (not "Clipped")
4. Click the **"Clip BJ's Coupons"** bookmark in your bookmarks bar
5. A dark overlay appears in the bottom-right corner showing progress:
   - First it **scrolls down** the page to load all coupons (BJ's lazy-loads them)
   - Then it **clicks each "Clip" button** one by one with a short random delay
   - A progress bar and counter show how many have been clipped
6. Wait for the green **"Done!"** message with your final count
7. Click the X on the overlay to dismiss it

### On Android

1. Open Chrome and go to [bjs.com/myCoupons](https://www.bjs.com/myCoupons)
2. Log in to your BJ's account if prompted
3. Make sure you're on the **"Available"** coupons tab
4. Tap the **address bar** and start typing `BJs Clip` (or whatever you named the bookmark)
5. Select the bookmark from the suggestions that appear
6. The same progress overlay appears — wait for it to finish
7. Tap the X to dismiss when done

### Timing

Each coupon takes about **0.6–0.7 seconds** to clip. Rough estimates:

| Coupons | Time |
|---|---|
| 50 | ~35 seconds |
| 100 | ~1 minute |
| 200 | ~2.5 minutes |
| 300 | ~3.5 minutes |

You can cancel at any time by tapping/clicking the **X** button on the overlay. Already-clipped coupons are not affected.

## Troubleshooting

### "No coupons to clip"

- All coupons may already be clipped. Refresh the page and check.
- Make sure you're on the **Available** tab, not the **Clipped** tab.
- If BJ's just released new coupons, give the page a moment to fully load before running the bookmarklet.

### Stops partway through / some coupons missed

- BJ's may have rate-limited your session. Wait about a minute, refresh the page, and run the bookmarklet again.
- Already-clipped coupons are automatically skipped on the next run — it picks up where it left off.

### Nothing happens when I click/tap the bookmark

- Verify you're on `bjs.com/myCoupons` and logged in. The bookmarklet will alert you if you're on the wrong site.
- Check that the bookmark URL starts with `javascript:` — this is the most common issue on Android.
- Try pasting the bookmarklet code directly into the address bar (type `javascript:` first, then paste the rest).

### Page layout changed / selectors broken

- BJ's occasionally updates their website HTML. When this happens, the bookmarklet may not find the clip buttons.
- Open the browser console (F12 on PC) after running the bookmarklet — it logs diagnostic info about the buttons it found on the page.
- The `CLIP_SELECTORS` array in `bookmarklet.js` can be updated with new selectors to match the updated page.

### Console / developer tools alternative

If the bookmarklet isn't working at all, you can paste the code directly into the browser console:

1. Go to `bjs.com/myCoupons` and log in
2. Open developer tools (F12 on PC, or on Android enable remote debugging)
3. Go to the Console tab
4. Copy the contents of `bookmarklet.js` and paste into the console
5. Press Enter

## How It Works

The bookmarklet runs in three phases:

1. **Scroll phase** — Scrolls down the page incrementally to trigger BJ's lazy-loading, which loads coupon cards into the DOM. Stops when no new buttons appear after two consecutive scroll steps (or after 20 seconds).

2. **Clip phase** — Finds all unclipped coupon buttons using multiple CSS selector strategies (with a text-content fallback). Clicks each one with a randomized delay between 555–707ms to avoid triggering rate limits. Makes up to 3 passes to catch any buttons that appeared late.

3. **Results phase** — Shows a summary of coupons clipped, skipped, and failed.

The bookmarklet uses 5 different CSS selectors plus a text-matching fallback to find clip buttons, making it resilient to BJ's frequent DOM changes.

## Disclaimer

Not affiliated with BJ's Wholesale Club. For personal use. Use at your own discretion.
