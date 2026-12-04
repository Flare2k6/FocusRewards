# FocusRewards

A browser-local family focus and rewards prototype. Original Blender stories show child progress and supportive parent check-ins. All displayed tracking and reward data are illustrative; there is no real parent authentication, device monitoring, cross-device syncing or payment flow.

## Open

On Windows, double-click `Start-FocusRewards.cmd`. It opens the website, parent story and app in Google Chrome and starts a loopback-only server if needed. Node.js must be installed or available through the existing Codex runtime. No package installation is required.

Alternatively, run `node tools/serve.cjs`, then open:

- http://127.0.0.1:4173/
- http://127.0.0.1:4173/pages/parents.html
- http://127.0.0.1:4173/pages/demo.html

The website files are at repository root. In the original local working folder, they are under `website/`.

## Validate

`node --test tests/*.test.cjs`

`node tools/check-site.cjs` (with the server running)

`node tools/build-release.cjs`

## Animation source

The new parent film is a silent 12-second H.264 MP4, with a WebP static fallback, viewport-based loading, reduced-motion support and keyboard-accessible pause/resume. Original procedural Blender build and render scripts are in `art/parent-support/`. The editable `.blend` is preserved in the local project and handoff ZIP; an automatic approval review blocked uploading that exact binary. The website does not depend on the `.blend`.

[Detailed verification, commands, sources and limits](docs/PARENT_STORY_VERIFICATION_2026-12-04.md).
