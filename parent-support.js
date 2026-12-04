/* Video is intentionally absent from the network until near view and motion is allowed. */
(() => {
  const base = new URL('.', document.currentScript.src);
  class ParentSupportStory extends HTMLElement {
    connectedCallback() {
      if (this.started) return;
      this.started = true;
      this.video = this.querySelector('video');
      this.button = this.querySelector('button');
      this.status = this.closest('figure').querySelector('[data-story-status]');
      this.motion = matchMedia('(prefers-reduced-motion: reduce)');
      this.manualPause = false;
      this.explicitPlay = false;
      this.inView = false;
      this.failed = false;
      this.video.muted = true;
      this.button.hidden = false;
      this.button.addEventListener('click', this.onToggle = () => {
        if (this.failed) {
          this.failed = false;
          this.manualPause = false;
          this.explicitPlay = true;
          this.video.load();
          this.sync();
          return;
        }
        if (!this.manualPause && !this.motion.matches && !this.video.paused) {
          this.manualPause = true;
        } else if (this.motion.matches && this.explicitPlay && !this.video.paused) {
          this.explicitPlay = false;
          this.manualPause = true;
        } else {
          this.manualPause = false;
          this.explicitPlay = true;
          this.loadVideo();
        }
        this.sync();
      });
      this.onMotion = () => {
        this.explicitPlay = false;
        this.manualPause = false;
        if (this.motion.matches) {
          this.video.pause();
          this.video.hidden = true;
          this.video.removeAttribute('src');
          this.video.load();
        }
        this.sync();
      };
      this.motion.addEventListener('change', this.onMotion);
      this.onVisibility = () => this.sync();
      document.addEventListener('visibilitychange', this.onVisibility);
      this.onLoaded = () => this.sync();
      this.onPlaying = () => { this.video.hidden = false; };
      this.onError = () => {
        this.failed = true;
        this.video.hidden = true;
        this.status.textContent = 'The film could not load. The illustration and story description are available below.';
        this.button.textContent = 'Retry animation';
      };
      this.video.addEventListener('loadeddata', this.onLoaded);
      this.video.addEventListener('playing', this.onPlaying);
      this.video.addEventListener('error', this.onError);
      if ('IntersectionObserver' in window) {
        this.observer = new IntersectionObserver(entries => {
          this.inView = entries[0].isIntersecting;
          this.sync();
        }, {rootMargin:'120px 0px', threshold:0.01});
        this.observer.observe(this);
      } else { this.inView = true; }
      this.sync();
    }
    loadVideo() {
      if (!this.video.hasAttribute('src')) {
        this.video.src = new URL('assets/animations/parent-support/parent-support.mp4', base).href;
        this.video.load();
      }
    }
    sync() {
      const allowed = !this.motion.matches || this.explicitPlay;
      const shouldPlay = this.isConnected && this.inView && !document.hidden && allowed && !this.manualPause && !this.failed;
      this.button.textContent = this.failed ? 'Retry animation' : shouldPlay ? 'Pause animation' : this.motion.matches && !this.explicitPlay ? 'Play animation' : 'Resume animation';
      if (this.failed) return;
      if (shouldPlay) {
        this.loadVideo();
        this.video.play().then(() => {
          if (this.video.paused || document.hidden || !this.inView) return;
          this.status.textContent = '';
          this.button.textContent = 'Pause animation';
        }).catch(error => {
          if (error.name === 'AbortError') return;
          this.manualPause = true;
          this.button.textContent = 'Play animation';
          this.status.textContent = 'Automatic playback is unavailable. Use Play animation to watch.';
        });
      } else {
        this.video.pause();
        if (this.motion.matches && !this.explicitPlay) this.video.hidden = true;
      }
    }
    disconnectedCallback() {
      this.video?.pause();
      this.observer?.disconnect();
      this.motion?.removeEventListener('change', this.onMotion);
      document.removeEventListener('visibilitychange', this.onVisibility);
      this.button?.removeEventListener('click', this.onToggle);
      this.video?.removeEventListener('loadeddata', this.onLoaded);
      this.video?.removeEventListener('playing', this.onPlaying);
      this.video?.removeEventListener('error', this.onError);
      this.started = false;
    }
  }
  if (!customElements.get('parent-support-story')) customElements.define('parent-support-story', ParentSupportStory);
})();
