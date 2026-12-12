"use strict";

const explore = document.getElementById("explore");
const presentation = document.getElementById("presentation");
const slides = Array.from(presentation.querySelectorAll("[data-slide]"));
const previous = document.getElementById("previous-slide");
const next = document.getElementById("next-slide");
const exitPresentation = document.getElementById("presentation-exit");
const fullscreen = document.getElementById("fullscreen");
const jump = document.getElementById("slide-jump");
const status = document.getElementById("presentation-status");
let activeSlide = 1;
let lastExploreHash = "#overview";
let exploreScroll = null;
let activeTrigger = null;
let chromeTimer = null;

function revealControls() {
  presentation.classList.remove("controls-hidden");
  window.clearTimeout(chromeTimer);
  if (document.fullscreenElement && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    chromeTimer = window.setTimeout(() => presentation.classList.add("controls-hidden"), 3000);
  }
}

function showSlide(number) {
  activeSlide = Math.max(1, Math.min(slides.length, number));
  slides.forEach((slide, index) => { slide.hidden = index + 1 !== activeSlide; });
  previous.disabled = activeSlide === 1;
  next.disabled = activeSlide === slides.length;
  jump.value = String(activeSlide);
  document.getElementById("slide-progress").textContent = activeSlide + " of " + slides.length;
  const progress = document.getElementById("slide-progress-segments");
  progress.replaceChildren(...slides.map((_, index) => {
    const segment = document.createElement("i");
    segment.className = index + 1 === activeSlide ? "active" : "";
    segment.setAttribute("aria-hidden", "true");
    return segment;
  }));
  slides[activeSlide - 1].querySelector("h1").focus({ preventScroll: true });
  window.scrollTo(0, 0);
  revealControls();
}

function route() {
  const hash = location.hash;
  const requested = hash.match(/^#present(?:\/(\d+))?$/);
  if (requested) {
    if (presentation.hidden) {
      explore.hidden = true;
      presentation.hidden = false;
      exitPresentation.href = lastExploreHash;
    }
    showSlide(Number(requested[1] || 1));
    return;
  }

  const wasPresenting = !presentation.hidden;
  presentation.hidden = true;
  explore.hidden = false;
  if (hash) lastExploreHash = hash;
  if (!wasPresenting) return;

  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (activeTrigger && exploreScroll !== null) {
    activeTrigger.focus({ preventScroll: true });
    window.scrollTo(0, exploreScroll);
  } else {
    document.getElementById(hash.slice(1))?.scrollIntoView();
  }
  activeTrigger = null;
  exploreScroll = null;
}

function changeSlide(number) {
  const target = Math.max(1, Math.min(slides.length, number));
  history.replaceState(null, "", "#present/" + target);
  showSlide(target);
}

for (const entry of document.querySelectorAll(".present-link")) {
  entry.addEventListener("click", () => {
    activeTrigger = entry;
    exploreScroll = window.scrollY;
    lastExploreHash = location.hash || "#overview";
  });
}

window.addEventListener("hashchange", route);
previous.addEventListener("click", () => changeSlide(activeSlide - 1));
next.addEventListener("click", () => changeSlide(activeSlide + 1));
jump.addEventListener("change", () => changeSlide(Number(jump.value)));
fullscreen.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    status.textContent = "";
  } catch {
    status.textContent = "Fullscreen is unavailable here. You can continue the presentation in this window.";
  }
});
document.addEventListener("fullscreenchange", () => {
  fullscreen.textContent = document.fullscreenElement ? "Exit fullscreen" : "Fullscreen";
  revealControls();
});
document.addEventListener("keydown", (event) => {
  if (presentation.hidden || event.altKey || event.ctrlKey || event.metaKey) return;
  revealControls();
  if (event.key === "Escape" && !document.fullscreenElement) {
    location.hash = exitPresentation.hash;
    return;
  }
  const target = event.target instanceof Element ? event.target : null;
  if (target?.closest("input, select, textarea, [contenteditable]")) return;
  if (event.code === "Space" && !target?.closest("button, a, summary")) {
    event.preventDefault();
    changeSlide(activeSlide + (event.shiftKey ? -1 : 1));
    return;
  }
  const keys = {
    ArrowLeft: activeSlide - 1, PageUp: activeSlide - 1,
    ArrowRight: activeSlide + 1, PageDown: activeSlide + 1,
    Home: 1, End: slides.length,
  };
  if (Object.hasOwn(keys, event.key)) {
    event.preventDefault();
    changeSlide(keys[event.key]);
  }
});

document.addEventListener("mousemove", () => {
  if (!presentation.hidden) revealControls();
});

route();
