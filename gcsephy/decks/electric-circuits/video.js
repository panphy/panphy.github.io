// Video slides: <div class="video" data-video="YouTube id">. The poster and play button are local,
// so the slide shows offline. A click loads the YouTube player; if the network can't be reached the
// frame shows the slide's .video-offline summary instead. Leaving the slide stops the video and
// puts the poster back, so returning to it tries the connection again.
(() => {
  const PROBE_MS = 4000;

  // A no-cors request settles only if YouTube answers; offline it rejects or times out.
  function reachable() {
    if (navigator.onLine === false) return Promise.resolve(false);
    const probe = fetch(`https://www.youtube-nocookie.com/favicon.ico?t=${Date.now()}`, { mode: 'no-cors', cache: 'no-store' })
      .then(() => true, () => false);
    const timeout = new Promise(resolve => setTimeout(() => resolve(false), PROBE_MS));
    return Promise.race([probe, timeout]);
  }

  function setUp(video) {
    const frame = video.querySelector('.video-frame');
    const play = video.querySelector('.video-play');
    const offline = video.querySelector('.video-offline');
    const slide = video.closest('.slide');
    let token = 0;

    function reset() {
      token += 1;
      frame.querySelectorAll('iframe').forEach(node => node.remove());
      offline.hidden = true;
      play.hidden = false;
    }

    play.addEventListener('click', () => {
      const mine = ++token;
      play.hidden = true;
      const iframe = document.createElement('iframe');
      iframe.src = `https://www.youtube-nocookie.com/embed/${video.dataset.video}?autoplay=1&rel=0&playsinline=1`;
      iframe.title = video.dataset.videoTitle || 'Video';
      iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      frame.appendChild(iframe);
      reachable().then(ok => {
        if (ok || mine !== token) return;
        frame.querySelectorAll('iframe').forEach(node => node.remove());
        offline.hidden = false;
      });
    });

    if (slide) {
      // Any change to the slide's class means it was left or reached (steps don't touch it), so the
      // video resets even when the slide is left and reached again before the observer runs.
      new MutationObserver(reset).observe(slide, { attributes: true, attributeFilter: ['class'] });
    }
  }

  document.querySelectorAll('#deck .video[data-video]').forEach(setUp);
})();
