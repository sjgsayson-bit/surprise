// =============================================================
// ELEMENTS
// =============================================================
const darkScene   = document.getElementById('dark-scene');
const lightScene  = document.getElementById('light-scene');
const overlay     = document.getElementById('flashlight-overlay');
const envelope    = document.getElementById('envelope');
const dragHint    = document.getElementById('drag-hint');
const lightBurst  = document.getElementById('light-burst');
const resetBtn    = document.getElementById('reset-btn');
const music       = document.getElementById('bg-music');
const soundToggle = document.getElementById('sound-toggle');

const VOLUME_SEARCHING = 0.55; // volume while hunting in the dark
const VOLUME_LETTER    = 0.18; // lower volume once the letter is open

let musicStarted = false;
let muted = false;
let opened = false;

// =============================================================
// FLASHLIGHT TRACKING (mouse + touch, same code path)
// =============================================================
function moveFlashlight(x, y){
  overlay.style.setProperty('--x', x + 'px');
  overlay.style.setProperty('--y', y + 'px');
}

function handlePointer(e){
  // works for mouse move AND touch drag, since pointer events unify both
  const x = e.clientX;
  const y = e.clientY;
  moveFlashlight(x, y);

  if (dragHint && !dragHint.classList.contains('fade')){
    dragHint.classList.add('fade');
  }
  tryStartMusic();
}

darkScene.addEventListener('pointermove', handlePointer, { passive: true });
darkScene.addEventListener('pointerdown', handlePointer, { passive: true });

// keep the flashlight centered by default on load so something is visible on desktop before first move
window.addEventListener('load', () => {
  moveFlashlight(window.innerWidth / 2, window.innerHeight / 2);
});

// =============================================================
// MUSIC — try to start it as soon as the person interacts with the dark
// (browsers require a user gesture before audio can autoplay)
// =============================================================
function tryStartMusic(){
  if (musicStarted || muted) return;
  music.volume = VOLUME_SEARCHING;
  const playPromise = music.play();
  if (playPromise !== undefined){
    playPromise.then(() => {
      musicStarted = true;
      updateSoundIcon();
    }).catch(() => {
      // autoplay blocked — will retry on next interaction
    });
  }
}

function updateSoundIcon(){
  soundToggle.textContent = muted ? '🔇' : '🔈';
}

soundToggle.addEventListener('click', () => {
  muted = !muted;
  if (muted){
    music.pause();
  } else {
    musicStarted = false; // allow re-trigger
    tryStartMusic();
    if (opened) music.volume = VOLUME_LETTER;
  }
  updateSoundIcon();
});

// =============================================================
// OPENING THE ENVELOPE
// =============================================================
function openEnvelope(e){
  if (opened) return;
  opened = true;

  const point = (e.touches && e.touches[0]) ? e.touches[0] : e;
  const x = point.clientX || window.innerWidth / 2;
  const y = point.clientY || window.innerHeight / 2;

  // flap opens
  envelope.classList.add('opened');
  const flap = envelope.querySelector('.envelope-flap');
  flap.style.transform = 'rotateX(180deg)';

  // lower the music for reading, once it's already playing
  if (musicStarted){
    fadeVolume(music, VOLUME_LETTER, 600);
  } else {
    music.volume = VOLUME_LETTER;
    tryStartMusic();
  }

  setTimeout(() => {
    lightBurst.style.setProperty('--bx', x + 'px');
    lightBurst.style.setProperty('--by', y + 'px');
    lightBurst.classList.add('animate');

    setTimeout(() => {
      darkScene.classList.add('hidden');
      lightScene.classList.remove('hidden');
      window.scrollTo(0, 0);
    }, 550);
  }, 500);
}

envelope.addEventListener('click', openEnvelope);
envelope.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') openEnvelope(e);
});

// =============================================================
// RESET — go back to the dark to find the envelope again
// =============================================================
resetBtn.addEventListener('click', () => {
  opened = false;
  lightScene.classList.add('hidden');
  darkScene.classList.remove('hidden');
  lightBurst.classList.remove('animate');
  envelope.querySelector('.envelope-flap').style.transform = '';
  fadeVolume(music, VOLUME_SEARCHING, 600);
});

// =============================================================
// small helper: smooth volume fade
// =============================================================
function fadeVolume(audioEl, target, duration){
  const start = audioEl.volume;
  const startTime = performance.now();
  function step(now){
    const t = Math.min(1, (now - startTime) / duration);
    audioEl.volume = start + (target - start) * t;
    if (t < 1) requestAnimationFrame(step);
  }
  requestAnimationFrame(step);
}
