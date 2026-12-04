/* Shared, self-hosted animation player for the website and browser app. */
(() => {
  const base = new URL('.', document.currentScript.src);
  const asset = name => new URL('assets/animations/star-journey/' + name, base).href;
  let viewerReady;
  function loadViewer() {
    if (!viewerReady) viewerReady = import(new URL('assets/vendor/model-viewer-4.1.0.min.js', base).href)
      .then(() => customElements.whenDefined('model-viewer'));
    return viewerReady;
  }
  class FocusJourney extends HTMLElement {
    connectedCallback() {
      if (this.shadowRoot) return;
      const root = this.attachShadow({ mode: 'open' });
      root.innerHTML = `<style>
        :host{display:block;height:auto!important;min-width:0;color:#fff1ce;background:#173f39;border-radius:18px;overflow:hidden;font:16px/1.5 system-ui,sans-serif;isolation:isolate}
        *{box-sizing:border-box}[hidden]{display:none!important}.stage{position:relative;aspect-ratio:16/9;background:#173f39}
        video,model-viewer{width:100%;height:100%;display:block;object-fit:contain}model-viewer{position:absolute;inset:0}
        .controls{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 14px;border-top:1px solid #b0d89d40;background:#173f39;color:#fff1ce}
        button{min-height:44px;padding:8px 15px;border:1px solid #b0d89d88;border-radius:999px;background:#fff1ce;color:#173f39;font:600 14px/1.3 system-ui,sans-serif;cursor:pointer}
        button:focus-visible{outline:3px solid #ffcb53;outline-offset:3px}button[aria-pressed=true]{background:#b0d89d}
        button:disabled{opacity:.6;cursor:wait}.status{font-size:14px;flex:1;min-width:120px;margin:0}a{color:inherit}
        @media(max-width:430px){.controls{padding:9px;gap:7px}.status{flex-basis:100%}button{flex:1}}
      </style><div class="stage"><video autoplay loop playsinline muted preload="auto" disablepictureinpicture disableremoteplayback poster="${asset('poster.webp')}" aria-label="A child walks to a golden star, collects it, and celebrates on a continuous loop"><source src="${asset('star-journey.mp4')}" type="video/mp4">Your browser cannot play this video. <a href="${asset('star-journey.mp4')}">Download the animation</a>.</video></div>
      <div class="controls"><button class="explore" type="button" aria-pressed="false">Explore in 3D</button><p class="status" role="status">Small steps. Bright rewards.</p></div>`;
      this.video = root.querySelector('video'); this.stage = root.querySelector('.stage');
      this.status = root.querySelector('.status'); this.explore = root.querySelector('.explore');
      this.video.muted = true;
      this.inView = false;
      this.mode = 'video';
      this.explore.addEventListener('click', () => this.mode === '3d' ? this.playStory() : this.open3D());
      this.video.addEventListener('error', () => { this.status.textContent = 'Video unavailable. Try the 3D view.'; });
      this.observer = new IntersectionObserver(entries => {
        this.inView = entries[0].isIntersecting;
        this.syncPlayback();
      });
      this.observer.observe(this);
      this.visibility = () => this.syncPlayback();
      document.addEventListener('visibilitychange', this.visibility);
    }
    disconnectedCallback() { this.video?.pause(); this.viewer?.pause(); this.observer?.disconnect(); document.removeEventListener('visibilitychange', this.visibility); }
    syncPlayback() {
      if (!this.isConnected || !this.inView || document.hidden) { this.video.pause(); this.viewer?.pause(); return; }
      if (this.mode === '3d') this.viewer?.play();
      else this.video.play().catch(() => { this.status.textContent = 'Automatic playback is unavailable in this browser.'; });
    }
    async playStory({ celebration = false } = {}) {
      this.mode = 'video';
      if (this.viewer) { this.viewer.pause(); this.viewer.hidden = true; }
      this.explore.setAttribute('aria-pressed', 'false'); this.explore.textContent = 'Explore in 3D'; this.video.hidden = false;
      this.status.textContent = celebration ? 'A moment well spent. Your star is earned.' : 'Small steps. Bright rewards.';
      this.syncPlayback();
    }
    async open3D() {
      this.video.pause(); this.explore.disabled = true; this.status.textContent = 'Opening the 3D garden…';
      try {
        await loadViewer();
        if (!this.isConnected) return;
        if (!this.viewer) {
          const viewer = document.createElement('model-viewer'); this.viewer = viewer;
          for (const [key, value] of Object.entries({ src: asset('star-journey.glb'), alt: 'FocusRewards child collecting a golden star in a garden', autoplay: '', 'camera-controls': '', 'touch-action': 'pan-y', 'camera-orbit': '30deg 62deg 12m', 'min-camera-orbit': 'auto auto 7m', 'max-camera-orbit': 'auto auto 22m', 'camera-target': '-0.65m 1.1m 0m', 'shadow-intensity': '0.7', exposure: '1.1', 'animation-name': 'Scene', 'interaction-prompt': 'none' })) viewer.setAttribute(key,value);
          viewer.addEventListener('load', () => { this.status.textContent = 'Drag to turn. Pinch to zoom. The journey loops automatically.'; this.syncPlayback(); });
          viewer.addEventListener('error', () => { this.playStory(); this.status.textContent = '3D is unavailable on this device. Showing the animated story.'; });
          this.stage.append(viewer);
        }
        this.mode = '3d'; this.viewer.hidden = false; this.video.hidden = true; this.explore.setAttribute('aria-pressed','true'); this.explore.textContent = 'Return to story';
        this.syncPlayback();
      } catch { this.playStory(); this.status.textContent = '3D could not open. Showing the animated story.'; }
      finally { this.explore.disabled = false; }
    }
  }
  if (!customElements.get('focus-journey')) customElements.define('focus-journey', FocusJourney);
})();
