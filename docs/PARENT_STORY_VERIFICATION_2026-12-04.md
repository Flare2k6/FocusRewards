# FocusRewards parent story — December 4, 2026

## Result

An original 12-second Blender animation depicts two separate rooms: a child finishes a reading session; a parent reviews a shared summary, checks a daily star cap, taps approval for family movie night, smiles and nods; the child celebrates. It is explicitly labeled as a concept with sample data. No camera feed, location map, device surveillance, real account data or live remote tracking appears.

The film is integrated into the homepage Parent section, the previously blank Parents page, and the browser app's Parent tab. Existing child animation and app state logic are preserved. An original lightweight garden SVG, warm light and forest shapes form a shared static background for the website and app, with opaque readable cards.

## Exact local preview URLs

- Website: http://127.0.0.1:4173/index.html#parent
- Parent story: http://127.0.0.1:4173/pages/parents.html
- Browser app: http://127.0.0.1:4173/pages/demo.html

Open these in desktop Chrome. The preview server is bound to this computer only. A hidden detached desktop server was started for the morning handoff. If the computer restarts, double-click `Start-FocusRewards.cmd`; it checks or starts the server and opens Chrome. No startup task, scheduled check, recurring automation or system setting was created. The computer must be awake for local links to work.

## Public website and repository

- Website: https://flare2k6.github.io/FocusRewards/
- Parent film: https://flare2k6.github.io/FocusRewards/pages/parents.html
- App: https://flare2k6.github.io/FocusRewards/pages/demo.html
- Repository: https://github.com/Flare2k6/FocusRewards

Public deployment was verified directly in desktop Chrome after commit `64286afb4a9c0edca68fdd2048df5b2b2effc9ee`. The new parent page, poster, silent 12-second 1280×720 movie and 10-second 1280-wide child movie loaded from the public GitHub Pages domain. Parent playback was resumed and its time advanced. The public app Parent tab and 390×844 layout passed, without horizontal overflow or inspected console errors. The public app's new parent-video source remained absent while the Child tab was shown. Public links do not depend on the local server or on keeping this computer awake. A follow-up commit includes the release-builder packaging correction and this verification note.

## Blender render and asset checks

- Blender 5.3.0; editable source `art/parent-support/parent-support.blend`; 210 objects, 23 animated objects, editable hierarchical poses, camera, materials, lights and timeline markers.
- Reopened the saved scene in a fresh Blender process and passed independent assertions.
- Rendered all 288 frames at 24 fps, 1280×720, using EEVEE. Inspected frames 1, 84, 150 and 210; refined portrait-phone readability, arm extension and the approval tap after visual review.
- At the approval tap, an independent world-space palm-to-phone distance check passes a 3.5 cm limit. The approval and summary states are checked at sampled frames.
- Reopened the final web MP4 in Blender: 288 decoded frames, 1280×720.
- No external image assets or linked user media. All models and animation were authored procedurally for this task.
- Web movie: `assets/animations/parent-support/parent-support.mp4`, 1,399,802 bytes, silent H.264 in MP4. Metadata is losslessly moved ahead of media bytes for fast start. WebP still: 32,824 bytes. Original scene and full rendered PNGs remain local.
- The original render is preserved separately from the optimized web movie. No GLB was added for the new film: the existing static stack already supports MP4, and a video preserves the lighting, typography and composition with a smaller runtime cost.
- Blender could not write its optional thumbnail to the user's thumbnail-cache directory during the first save. The scene saved and subsequently reopened and rendered successfully; this is not a scene-file failure.

## Chrome and mobile checks

- Used the desktop Chrome connection, not the integrated ChatGPT browser.
- Inspected website and Parent page at desktop size, and app and Parent page at a 390×844 viewport (375 CSS content pixels after scrollbar). No horizontal overflow in the tested views. Also inspected the natural 943-pixel Chrome layout.
- Verified decoded 12-second playback, automatic muted looping, pause, keyboard resume, lazy source assignment and the readable expandable story.
- Homepage parent-video source remains absent at the top of the page; it loads only near its section. Hidden app Parent view likewise does not load the new film until visited and near view.
- Chrome test harness simulated the reduced-motion media preference: still visible, no video source, zero video frames and no MP4 request before explicit opt-in. Explicit play worked; pause restored the still. This tests the component in Chrome under a simulated preference, not a physical device or operating-system setting.
- Loop verified by video time wrapping from 10.6058 seconds to 7.0985 seconds while total presented frames increased from 258 to 463. Two dropped frames were observed across 463 frames (about 0.43%) on this desktop. This is a local playback sample, not a Lighthouse score or a device-wide performance guarantee.
- Local MP4 transfer took 25 ms in that Chrome sample. The still took 15 ms. These are local-machine timings, not Internet or cellular benchmarks.
- Checked console warnings/errors on the website and app: none in the inspected sessions.
- A 10-second demo session raised the sample balance from 44 to 46 stars; requested Pick Family Dinner for 20 stars, switched to Parent, approved it, and verified the Approved state with 26 available stars and zero pending requests. Keyboard star-rate adjustment and restoration were exercised. Existing demo data was preserved rather than reset.
- Physical iPhone/Android testing, real account security, cross-device syncing and real tracking are not verified or implemented by this change.

## Tests and syntax

- `node --test website/tests/*.test.cjs` — 23 passed, 0 failed (16 existing state/store tests plus 7 behavioral media tests).
- All project `.js` and `.cjs` files passed `node --check`; unchanged bundled vendor code was excluded from that project-source pass.
- `node website/tools/check-site.cjs` — 9 HTML files checked, no missing local references; parent page HTTP 200; video byte range HTTP 206 with 1024 requested bytes; invalid range HTTP 416; H.264 signature, metadata-first layout and a 2 MB movie budget passed.
- `node website/tools/build-release.cjs` — generated a self-contained website/app release.
- Existing-file fingerprint audit: `index.html`, `pages/demo.html`, the formerly blank `pages/parents.html`, and the release builder changed; 42 pre-existing website files were unchanged, including the other task's child-animation player and app logic. The release builder now also packages the server, launcher tools and tests so the handoff works after extraction. Backups and baseline fingerprints are under `docs/parent-support-backup-2026-12-04/` locally.
- Related project chats were read: Chrome Links Provided; Create FocusRewards Blender animation; Preview FocusRewards animations live. Both earlier implementation tasks had completed; no conflicting active editor was identified. No new agent or recurring check was launched.

## Commands to reproduce

From the original local workspace (PowerShell):

```powershell
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' -b --python art/parent-support/build_parent_support.py
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' -b art/parent-support/parent-support.blend --python art/parent-support/refine_hands.py
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' -b art/parent-support/parent-support.blend --python art/parent-support/render_parent_support.py
& 'C:/Users/Keion''s PC/.cache/codex-runtimes/codex-primary-runtime/dependencies/python/python.exe' art/parent-support/prepare_web.py
& 'C:/Program Files (x86)/Steam/steamapps/common/Blender/blender.exe' -b art/parent-support/parent-support.blend --python art/parent-support/verify_scene.py
node website/tools/build-parent-page.cjs
node --test website/tests/*.test.cjs
node website/tools/check-site.cjs
node website/tools/build-release.cjs
```

The builder intentionally refuses to overwrite an existing `.blend`. Move it aside before an intentional rebuild. Pillow is needed only for the poster-export step; Node has no package-install requirement. In a GitHub checkout with the website at repository root, omit the `website/` prefix from Node command paths.

## Research applied

- [Blender video formats](https://docs.blender.org/manual/en/latest/files/media/video_formats.html): H.264/MP4 choice; also verified against the installed Blender 5.3 encoder and actual decoded export.
- [Chrome media lazy loading](https://developer.chrome.com/docs/modern-web-guidance/guides/performance/lazy-load-video-and-audio): explicit dimensions, deferred media loading, inline muted playback and motion preferences. This component uses source assignment behind IntersectionObserver for compatibility.
- [W3C SCR40](https://www.w3.org/WAI/WCAG22/Techniques/client-side-script/SCR40): evaluating motion preference before running animation.

## GitHub limitation

The connected GitHub login and repository owner both resolve to Flare2k6, and repository permissions include push. Automatic approval review nevertheless rejected uploading the exact editable Blender binary, including after that ownership and original-asset evidence was supplied. Its stated reason was that exact-payload authorization was missing. The `.blend` remains available locally and in the local handoff package; it must not be uploaded through another route without approval. Flattened web artwork and text source are handled separately; publication state is recorded in the local handoff receipt.
