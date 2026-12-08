AURA NOVA — GITHUB PAGES STARTER

FILES
- index.html: main dashboard based on your reference layout
- games.html + games.js: five playable puzzle prototypes
- assistant.html: AURA voice greeting demo
- music.html: browser tone generator and local audio-file player
- library.html: simple local saved item demo
- settings.html: purple/cyan/pink themes and motion preference
- profile.html: local display-name setting
- security.html: privacy information
- gifts.html: future rewards page
- style.css: shared liquid-glass dashboard design
- script.js: shared navigation search, speech, chat demo and service-worker registration
- manifest.json: installable web app details
- sw.js: offline caching service worker
- icon.svg: app icon

IMPORTANT
1. Upload all files into the same GitHub repository root.
2. Keep your existing aura.png image and upload it beside index.html. The dashboard uses it for the holographic character. If you do not have aura.png, the page shows a stylised placeholder instead.
3. GitHub Pages must be enabled in repository Settings > Pages, using your main branch and root folder.
4. Open the published HTTPS website once while online. The service worker then caches the main pages for offline use.
5. If the service worker shows an old version after updates, refresh the site or clear the site's stored data in your browser.
6. The assistant chat is a local demo, not a connected AI. Do not put a private AI API key in public JavaScript.
7. Games are working starter implementations/prototypes. Sudoku starts with a fixed puzzle; Bottle Fill and Sliding Blocks are simple puzzle modes; Mahjong is a simplified pair-matching version; Nonograms uses a small pattern puzzle.
8. PWA install availability depends on browser/device support. Some browsers may not treat SVG as an install icon; if so, add 192x192 and 512x512 PNG icons and update manifest.json.
