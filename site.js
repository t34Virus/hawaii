// Copy buttons, card clips that play while visible, case-study popups and the project video player.
// One click handler serves every button, including the ones inside a case study after it opens.
(function () {
  const status = document.getElementById("status");
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const root = document.documentElement;

  function flash(btn, text, ok) {
    if (!btn.dataset.label) btn.dataset.label = btn.textContent;
    btn.textContent = text;
    btn.classList.toggle("done", ok !== false);
    clearTimeout(btn._timer);
    btn._timer = setTimeout(() => {
      btn.textContent = btn.dataset.label;
      btn.classList.remove("done");
    }, 2400);
    status.textContent = text;
  }

  function selectNode(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
  }

  // A block's text: bios keep a blank line between paragraphs; project summaries keep one fact per line.
  function blockText(el) {
    const paras = [...el.querySelectorAll("p")].map((p) => p.textContent.trim());
    if (!paras.length) return el.textContent.trim();
    return paras.join(el.dataset.join === "line" ? "\n" : "\n\n");
  }

  async function copyText(btn, text, fallbackEl) {
    try {
      await navigator.clipboard.writeText(text);
      flash(btn, btn.dataset.done || "Copied");
    } catch {
      if (fallbackEl) selectNode(fallbackEl);
      flash(btn, fallbackEl ? "Selected: press Ctrl+C or ⌘C" : "Couldn't copy here", false);
    }
  }

  // Photos: browsers only take PNG images on the clipboard, so the JPEG is redrawn as a PNG first.
  function pngFrom(src) {
    return fetch(src)
      .then((r) => {
        if (!r.ok) throw new Error("fetch");
        return r.blob();
      })
      .then((blob) => createImageBitmap(blob))
      .then(
        (bmp) =>
          new Promise((resolve, reject) => {
            const c = document.createElement("canvas");
            c.width = bmp.width;
            c.height = bmp.height;
            c.getContext("2d").drawImage(bmp, 0, 0);
            c.toBlob((b) => (b ? resolve(b) : reject(new Error("png"))), "image/png");
          }),
      );
  }

  async function copyImage(btn) {
    if (!navigator.clipboard || !window.ClipboardItem) {
      flash(btn, "Use Download instead", false);
      return;
    }
    try {
      // The item is created during the click, with the PNG still on its way (Safari requires this).
      await navigator.clipboard.write([new ClipboardItem({ "image/png": pngFrom(btn.dataset.copyImg) })]);
      flash(btn, btn.dataset.done || "Copied");
    } catch {
      flash(btn, "Use Download instead", false);
    }
  }

  // Every project's summary, in page order, from the case-study templates.
  function allSummaries() {
    return [...document.querySelectorAll("template[id^='case-']")]
      .map((t) => t.content.querySelector(".copy-block"))
      .filter(Boolean)
      .map((el) => [...el.querySelectorAll("p")].map((p) => p.textContent.trim()).join("\n"))
      .join("\n\n");
  }

  // ---------- Video ----------
  function videoSrc(el) {
    return el.dataset.vimeo
      ? `https://player.vimeo.com/video/${encodeURIComponent(el.dataset.vimeo)}?autoplay=1&title=0&byline=0&portrait=0&dnt=1`
      : `https://www.youtube-nocookie.com/embed/${encodeURIComponent(el.dataset.youtube)}?autoplay=1&rel=0`;
  }
  function makeIframe(el) {
    const iframe = document.createElement("iframe");
    iframe.src = videoSrc(el);
    iframe.title = el.dataset.title || "Project video";
    iframe.allow = "autoplay; fullscreen; picture-in-picture";
    iframe.allowFullscreen = true;
    return iframe;
  }

  const player = document.getElementById("player");
  const playerFrame = document.getElementById("player-frame");
  const playerTitle = document.getElementById("player-title");
  let playerOpener = null;
  function openPlayer(btn) {
    const aspect = Number.parseFloat(btn.dataset.aspect);
    playerFrame.style.setProperty("--aspect", aspect > 0 ? String(aspect) : "16 / 9");
    playerFrame.style.width = aspect > 0 && aspect < 1 ? "min(100%, calc((100vh - 110px) * " + aspect + "))" : "";
    playerFrame.replaceChildren(makeIframe(btn));
    playerTitle.textContent = btn.dataset.title || "";
    playerOpener = btn;
    player.showModal();
  }
  player.addEventListener("close", () => {
    playerFrame.replaceChildren();
    if (playerOpener) playerOpener.focus();
  });
  player.addEventListener("click", (e) => {
    if (e.target === player) player.close();
  });
  document.getElementById("player-close").addEventListener("click", () => player.close());

  // ---------- Case studies ----------
  const caseDialog = document.getElementById("case");
  const caseContent = document.getElementById("case-content");
  const caseKicker = document.getElementById("case-kicker");
  let caseOpener = null;

  function openCase(slug, opener) {
    const tpl = document.getElementById("case-" + slug);
    if (!tpl) return false;
    caseContent.replaceChildren(tpl.content.cloneNode(true));
    caseKicker.textContent = tpl.dataset.kicker || "";
    caseOpener = opener || null;
    if (!caseDialog.open) caseDialog.showModal();
    caseDialog.scrollTop = 0;
    root.classList.add("locked");
    // A link with this hash opens the same case study, so one project can be shared on its own.
    if (location.hash !== "#case-" + slug) history.replaceState(null, "", "#case-" + slug);
    const clip = caseContent.querySelector(".case-media video");
    if (clip && !reduceMotion) {
      clip.preload = "auto";
      const p = clip.play();
      if (p) p.catch(() => {});
    }
    caseDialog.querySelector("#case-close").focus();
    return true;
  }
  function closeCase() {
    if (caseDialog.open) caseDialog.close();
  }
  caseDialog.addEventListener("close", () => {
    caseContent.replaceChildren(); // stops any video playing inside
    root.classList.remove("locked");
    if (location.hash.startsWith("#case-")) history.replaceState(null, "", location.pathname + location.search);
    if (caseOpener) caseOpener.focus();
  });
  caseDialog.addEventListener("click", (e) => {
    if (e.target === caseDialog) closeCase();
  });
  document.getElementById("case-close").addEventListener("click", closeCase);

  function openFromHash() {
    const m = location.hash.match(/^#case-([a-z0-9-]+)$/);
    if (m) openCase(m[1]);
  }
  window.addEventListener("hashchange", openFromHash);
  openFromHash();

  // ---------- Copy mode switch (top right): red hides every copy and download control, green shows them ----------
  const copySwitch = document.getElementById("copy-switch");
  const copyToggle = document.getElementById("copy-toggle");
  const copyTip = document.getElementById("copy-tip");
  const TIP_ON = "Copy buttons are on: copy the bio, photos and project summaries, and download images. Switch off to hide them.";
  const TIP_OFF = "Copy buttons are off. Switch on to copy the bio, photos and project summaries, and to download images.";
  function setCopyMode(on, announce) {
    root.dataset.copy = on ? "on" : "off";
    copySwitch.setAttribute("aria-checked", on ? "true" : "false");
    copyTip.textContent = on ? TIP_ON : TIP_OFF;
    try {
      localStorage.setItem("copyMode", on ? "on" : "off");
    } catch {
      // Private windows can refuse storage; the switch still works for this visit.
    }
    if (announce) {
      status.textContent = on ? "Copy buttons on" : "Copy buttons off";
      // Phones have no hover, so the tip shows for a moment after each tap.
      copyToggle.classList.add("show-tip");
      clearTimeout(copyToggle._timer);
      copyToggle._timer = setTimeout(() => copyToggle.classList.remove("show-tip"), 2600);
    }
  }
  setCopyMode(root.dataset.copy === "on", false);
  copySwitch.addEventListener("click", () => setCopyMode(root.dataset.copy !== "on", true));

  // ---------- Photo viewer: a photo, clip or case-study image full screen, with its set as a carousel ----------
  const viewer = document.getElementById("viewer");
  const vMedia = document.getElementById("viewer-media");
  const vCaption = document.getElementById("viewer-caption");
  const vCount = document.getElementById("viewer-count");
  const vPrev = document.getElementById("viewer-prev");
  const vNext = document.getElementById("viewer-next");
  let vItems = [];
  let vAt = 0;
  let vOpener = null;

  function showItem(i) {
    vAt = (i + vItems.length) % vItems.length;
    const it = vItems[vAt];
    let el;
    if (it.dataset.type === "video") {
      el = document.createElement("video");
      el.src = it.dataset.src;
      if (it.dataset.poster) el.poster = it.dataset.poster;
      el.controls = true;
      el.muted = true;
      el.loop = true;
      el.playsInline = true;
    } else {
      el = document.createElement("img");
      el.src = it.dataset.src;
      const thumb = it.querySelector("img");
      el.alt = thumb ? thumb.alt : "";
    }
    vMedia.replaceChildren(el);
    if (el.tagName === "VIDEO" && !reduceMotion) {
      const p = el.play();
      if (p) p.catch(() => {});
    }
    vCaption.textContent = it.dataset.caption || "";
    vCount.textContent = vItems.length > 1 ? vAt + 1 + " / " + vItems.length : "";
    vPrev.hidden = vItems.length < 2;
    vNext.hidden = vItems.length < 2;
  }
  function openViewer(btn) {
    // Inside an open case study, the carousel is that project's images; elsewhere, the section's set.
    const scope = btn.closest("#case-content") || document;
    vItems = [...scope.querySelectorAll('[data-zoom="' + btn.dataset.zoom + '"]')];
    vOpener = btn;
    showItem(vItems.indexOf(btn));
    if (!viewer.open) viewer.showModal();
    root.classList.add("locked");
  }
  viewer.addEventListener("close", () => {
    vMedia.replaceChildren(); // stops a playing clip
    if (!caseDialog.open) root.classList.remove("locked");
    if (vOpener) vOpener.focus();
  });
  document.getElementById("viewer-close").addEventListener("click", () => viewer.close());
  vPrev.addEventListener("click", () => showItem(vAt - 1));
  vNext.addEventListener("click", () => showItem(vAt + 1));
  // A click on the dark space around the photo closes the viewer.
  viewer.addEventListener("click", (e) => {
    if (e.target === viewer || e.target.id === "viewer-stage" || e.target.id === "viewer-media") viewer.close();
  });
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") showItem(vAt - 1);
    else if (e.key === "ArrowRight") showItem(vAt + 1);
  });
  let touchX = null;
  viewer.addEventListener("touchstart", (e) => {
    touchX = e.touches[0].clientX;
  }, { passive: true });
  viewer.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 50 && vItems.length > 1) showItem(vAt + (dx < 0 ? 1 : -1));
  });

  // ---------- Bio: Short bio first; "Full bio" slides the card open and fades the full text in ----------
  const bioPanel = document.getElementById("bio-card");
  if (bioPanel) {
    const stage = document.getElementById("bio-stage");
    const shortEl = document.getElementById("bio-short");
    const fullEl = document.getElementById("bio-full");
    const toggle = document.getElementById("bio-toggle");
    const heading = document.getElementById("bio-heading");
    const count = document.getElementById("bio-count");
    const copyBtn = document.getElementById("bio-copy");
    let busy = false;
    const finish = () => {
      stage.style.height = "";
      busy = false;
      // After sliding back to the short bio, make sure the card's top is on screen (phones can overshoot).
      if (bioPanel.dataset.view === "short" && bioPanel.getBoundingClientRect().top < 0) {
        bioPanel.scrollIntoView({ block: "start" });
      }
    };
    const showBio = (full) => {
      const from = full ? shortEl : fullEl;
      const to = full ? fullEl : shortEl;
      bioPanel.dataset.view = full ? "full" : "short";
      heading.textContent = full ? "Full bio" : "Short bio";
      toggle.textContent = full ? "Short bio" : "Full bio";
      toggle.setAttribute("aria-expanded", full ? "true" : "false");
      count.textContent = (full ? bioPanel.dataset.fullWords : bioPanel.dataset.shortWords) + " words";
      copyBtn.dataset.copyText = to.id;
      copyBtn.dataset.label = "";
      copyBtn.textContent = full ? "Copy full bio" : "Copy short bio";
      if (reduceMotion) {
        from.hidden = true;
        to.hidden = false;
        return;
      }
      busy = true;
      stage.style.height = stage.offsetHeight + "px"; // hold the current height
      from.hidden = true;
      to.hidden = false;
      to.classList.add("fading");
      const target = to.offsetHeight; // the new text's natural height
      requestAnimationFrame(() => {
        stage.style.height = target + "px"; // slide
        to.classList.remove("fading"); // fade in
      });
      const onEnd = (e) => {
        if (e.target !== stage || e.propertyName !== "height") return;
        stage.removeEventListener("transitionend", onEnd);
        finish();
      };
      stage.addEventListener("transitionend", onEnd);
      setTimeout(() => {
        stage.removeEventListener("transitionend", onEnd);
        if (busy) finish();
      }, 800);
      // Going back to the short bio from far down the page: bring the card's top back into view.
      if (!full && bioPanel.getBoundingClientRect().top < 0) {
        bioPanel.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    };
    toggle.addEventListener("click", () => {
      if (!busy) showBio(bioPanel.dataset.view !== "full");
    });
  }

  // ---------- One handler for every button ----------
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("button, a");
    if (!btn) return;
    if (btn.dataset.zoom) {
      openViewer(btn);
    } else if (btn.dataset.case) {
      openCase(btn.dataset.case, btn);
    } else if (btn.hasAttribute("data-copy-all")) {
      copyText(btn, allSummaries(), null);
    } else if (btn.dataset.copyText) {
      const el = document.getElementById(btn.dataset.copyText);
      if (el) copyText(btn, blockText(el), el);
    } else if (btn.dataset.copyImg) {
      copyImage(btn);
    } else if (btn.hasAttribute("data-play-inline")) {
      // Inside a case study: the full video replaces the clip at the top.
      const media = btn.closest(".case-media");
      const aspect = Number.parseFloat(btn.dataset.aspect);
      if (aspect > 0) media.style.aspectRatio = String(aspect);
      // A portrait video (OLG's kiosk) fits the screen height instead of filling the width.
      if (aspect > 0 && aspect < 1) {
        media.style.width = "min(100%, calc(75dvh * " + aspect + "))";
        media.style.marginInline = "auto";
      }
      media.replaceChildren(makeIframe(btn));
    } else if (btn.dataset.vimeo || btn.dataset.youtube) {
      openPlayer(btn);
    }
  });

  // ---------- Card clips: play while hovered on desktop, and while mostly on screen on phones ----------
  const clips = [...document.querySelectorAll(".clip video")];
  const play = (v) => {
    if (v.preload === "none") v.preload = "auto";
    const p = v.play();
    if (p) p.catch(() => {});
  };
  function watch(list) {
    if (!("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => (e.isIntersecting ? play(e.target) : e.target.pause())),
      { threshold: 0.6 },
    );
    list.forEach((v) => io.observe(v));
  }
  // Community clips play while on screen, on every device.
  const loops = [...document.querySelectorAll("video[data-loop]")];
  if (!reduceMotion && loops.length) watch(loops);
  if (!reduceMotion) {
    const hover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (hover) {
      clips.forEach((v) => {
        const card = v.closest(".work");
        card.addEventListener("mouseenter", () => play(v));
        card.addEventListener("mouseleave", () => v.pause());
        card.addEventListener("focusin", () => play(v));
        card.addEventListener("focusout", (e) => {
          if (!card.contains(e.relatedTarget)) v.pause();
        });
      });
      // The first card's clip plays on its own while on screen, so the first thing seen in Work is moving.
      const lead = document.querySelector(".clip video[data-lead]");
      if (lead) watch([lead]);
    } else {
      watch(clips);
    }
  }
})();
