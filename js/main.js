(() => {
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const navLinks = document.querySelector(".nav-links");
  const menuToggle = document.querySelector(".menu-toggle");

  const closeMenu = () => {
    if (!navLinks || !menuToggle) return;
    navLinks.classList.remove("is-open");
    menuToggle.setAttribute("aria-expanded", "false");
    menuToggle.setAttribute("aria-label", "Open navigation menu");
  };

  menuToggle?.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Open navigation menu" : "Close navigation menu");
    navLinks?.classList.toggle("is-open", !isOpen);
  });

  document.querySelectorAll('a[href^="#"]').forEach((link) => {
    link.addEventListener("click", (event) => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      event.preventDefault();
      target.scrollIntoView({ behavior: reducedMotion.matches ? "auto" : "smooth", block: "start" });
      closeMenu();
    });
  });

  const revealItems = document.querySelectorAll("[data-reveal]");
  if ("IntersectionObserver" in window && !reducedMotion.matches) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.13 });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  const parallaxItems = [...document.querySelectorAll("[data-parallax]")];
  let scrollPending = false;
  const updateParallax = () => {
    const scrollY = window.scrollY;
    parallaxItems.forEach((item) => {
      const speed = Number(item.dataset.parallax) || 0;
      const offset = Math.max(-100, Math.min(100, scrollY * speed));
      item.style.transform = `translate3d(0, ${offset}px, 0)`;
    });
    scrollPending = false;
  };
  if (!reducedMotion.matches) {
    window.addEventListener("scroll", () => {
      if (!scrollPending) {
        window.requestAnimationFrame(updateParallax);
        scrollPending = true;
      }
    }, { passive: true });
    updateParallax();
  }

  const nameAnswer = document.querySelector(".name-answer");
  const nameAnswerSvg = nameAnswer?.querySelector(".name-answer-svg");
  const revealAnswerButton = nameAnswer?.querySelector(".name-answer-reveal");
  const hideAnswerButton = nameAnswer?.querySelector(".name-answer-hide");
  const setNameAnswerRevealed = (isRevealed) => {
    if (!nameAnswer || !nameAnswerSvg || !revealAnswerButton || !hideAnswerButton) return;
    nameAnswer.classList.toggle("is-revealed", isRevealed);
    nameAnswerSvg.setAttribute("aria-hidden", String(!isRevealed));
    revealAnswerButton.setAttribute("aria-expanded", String(isRevealed));
    hideAnswerButton.setAttribute("aria-expanded", String(isRevealed));
    revealAnswerButton.hidden = isRevealed;
    hideAnswerButton.hidden = !isRevealed;
  };
  revealAnswerButton?.addEventListener("click", () => setNameAnswerRevealed(true));
  hideAnswerButton?.addEventListener("click", () => setNameAnswerRevealed(false));

  const lightbox = document.querySelector(".page-lightbox");
  const lightboxImage = lightbox?.querySelector(".lightbox-image");
  const lightboxCaption = lightbox?.querySelector(".lightbox-caption");
  const closeLightbox = () => {
    if (lightbox?.open) lightbox.close();
  };
  document.querySelectorAll("[data-lightbox-src]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!lightbox || !lightboxImage || !lightboxCaption || typeof lightbox.showModal !== "function") return;
      lightboxImage.src = button.dataset.lightboxSrc;
      lightboxImage.alt = button.dataset.lightboxAlt || "";
      lightboxCaption.textContent = button.querySelector("span")?.textContent || "Original book page";
      lightbox.showModal();
      lightbox.querySelector(".lightbox-close").focus();
    });
  });
  lightbox?.querySelector(".lightbox-close")?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });

  const gamePanel = document.querySelector(".game-panel");
  const status = document.querySelector(".game-status");
  const solveMessage = document.querySelector(".solve-message");
  const placedGroup = document.querySelector(".placed-strokes");
  const pieceButtons = [...document.querySelectorAll(".stroke-piece")];
  const placedPieces = new Set();
  const strokePaths = {
    "n-diagonal": "M38 40L108 150",
    "e-middle": "M148 95H214",
    "t-top": "M248 40H326"
  };

  pieceButtons.forEach((button) => {
    button.addEventListener("click", () => {
      const piece = button.dataset.piece;
      if (!strokePaths[piece]) {
        gamePanel?.classList.remove("shake");
        void gamePanel?.offsetWidth;
        gamePanel?.classList.add("shake");
        status.textContent = "Not quite. Try a different stroke.";
        status.classList.add("is-error");
        button.setAttribute("aria-pressed", "false");
        return;
      }
      if (placedPieces.has(piece)) return;

      placedPieces.add(piece);
      button.disabled = true;
      button.setAttribute("aria-pressed", "true");
      document.querySelector(`[data-slot="${piece}"]`)?.classList.add("is-filled");
      const path = document.createElementNS("http://www.w3.org/2000/svg", "path");
      path.setAttribute("d", strokePaths[piece]);
      placedGroup?.append(path);
      status.classList.remove("is-error");

      if (placedPieces.size === Object.keys(strokePaths).length) {
        status.textContent = "Every stroke is in its place.";
        solveMessage.hidden = false;
        solveMessage.querySelector("strong")?.focus?.();
      } else {
        status.textContent = `${3 - placedPieces.size} ${3 - placedPieces.size === 1 ? "stroke" : "strokes"} left to find.`;
      }
    });
  });

  document.querySelector(".reset-button")?.addEventListener("click", () => {
    placedPieces.clear();
    pieceButtons.forEach((button) => {
      button.disabled = false;
      button.setAttribute("aria-pressed", "false");
    });
    document.querySelectorAll(".slot").forEach((slot) => slot.classList.remove("is-filled"));
    placedGroup?.replaceChildren();
    solveMessage.hidden = true;
    status.textContent = "Tap a stroke to place it.";
    status.classList.remove("is-error");
    pieceButtons[0]?.focus();
  });

  const copyButton = document.querySelector("[data-copy-email]");
  let copyTimer;
  copyButton?.addEventListener("click", async () => {
    const email = copyButton.dataset.copyEmail;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(email);
      } else {
        const temporaryInput = document.createElement("textarea");
        temporaryInput.value = email;
        temporaryInput.setAttribute("readonly", "");
        temporaryInput.style.position = "fixed";
        temporaryInput.style.opacity = "0";
        document.body.append(temporaryInput);
        temporaryInput.select();
        const copied = document.execCommand("copy");
        temporaryInput.remove();
        if (!copied) throw new Error("Clipboard copy failed");
      }
      copyButton.classList.add("is-copied");
      copyButton.setAttribute("aria-label", "Email address copied");
      clearTimeout(copyTimer);
      copyTimer = window.setTimeout(() => {
        copyButton.classList.remove("is-copied");
        copyButton.setAttribute("aria-label", "Copy email address");
      }, 1800);
    } catch {
      copyButton.setAttribute("aria-label", "Copy failed. Select the email address to copy it.");
    }
  });
})();