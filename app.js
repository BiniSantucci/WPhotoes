(function publicPortfolioRuntime() {
  "use strict";

  const SLIDESHOW_ID = "col-slideshow";
  const THEME_KEY = "editorial_portfolio_theme_sq_v1";
  const main = document.getElementById("app-main");
  const escapeHtml = (value = "") => String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[char]));
  const photosIn = (collection) => collection.id === SLIDESHOW_ID
    ? state.photos.filter((photo) => photo.collectionId !== SLIDESHOW_ID)
    : state.photos.filter((photo) => photo.collectionId === collection.id);
  const shuffled = (items) => {
    const result = [...items];
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  };
  let state;
  let view = "home";
  let collectionId = null;
  let slideshowPhotos = [];
  let slideshowIndex = 0;
  let lightboxPhotos = [];
  let lightboxIndex = 0;
  let lightboxRequest = 0;

  function showToast(message) {
    const container = document.getElementById("toast-container");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    window.setTimeout(() => toast.remove(), 3500);
  }

  function imageMarkup(src, alt, className = "", lazy = true) {
    return `<img class="${className}" src="${escapeHtml(src || "")}" alt="${escapeHtml(alt || "")}" ${lazy ? 'loading="lazy"' : ""} />`;
  }

  function instagramHref(value) {
    const input = String(value || "").trim();
    if (!input) return "";
    if (/^@?[A-Za-z0-9._]+$/.test(input)) return `https://www.instagram.com/${input.replace(/^@/, "")}/`;
    try {
      const url = new URL(input);
      return url.protocol === "https:" || url.protocol === "http:" ? url.href : "";
    } catch {
      return "";
    }
  }

  function updateChrome() {
    document.getElementById("nav-brand-name").textContent = state.brand || "";
    document.getElementById("footer-brand").textContent = state.brand || "";
    document.getElementById("footer-copy").textContent = state.contact.copyright || "";
    const logo = document.getElementById("nav-logo");
    if (state.home.logo) {
      logo.src = state.home.logo;
      logo.classList.remove("hidden");
    } else {
      logo.removeAttribute("src");
      logo.classList.add("hidden");
    }
    const instagram = instagramHref(state.contact.instagram);
    document.getElementById("footer-social-links").innerHTML = [
      instagram ? `<a href="${escapeHtml(instagram)}" target="_blank" rel="noopener">Instagram</a>` : "",
      state.contact.behance ? `<a href="${escapeHtml(state.contact.behance)}" target="_blank" rel="noopener">Behance</a>` : "",
      state.contact.email ? `<a href="mailto:${escapeHtml(state.contact.email)}">Email</a>` : "",
      state.contact.phone ? `<a href="tel:${escapeHtml(state.contact.phone.replace(/[^\d+]/g, ""))}">Telefono</a>` : ""
    ].join("");
    document.querySelectorAll(".nav-link").forEach((button) => {
      button.classList.toggle("active", button.dataset.view === view || (view === "collection-detail" && button.dataset.view === "collections"));
    });
    updateHeaderOverlay();
  }

  function updateHeaderOverlay() {
    document.getElementById("site-header").classList.toggle("over-hero", view === "home" && window.scrollY < 80);
  }

  function renderHomeCategory(collection) {
    const photos = shuffled(photosIn(collection)).slice(0, 3);
    const background = photos[0];
    const galleryPhotos = photos.slice(1);
    return `
      <section class="home-category-banded" id="home-${escapeHtml(collection.id)}">
        <div class="home-category-band" aria-hidden="true"></div>
        <div class="home-category-stage">
          ${background ? imageMarkup(background.backdropSrc || background.src, "", "home-category-backdrop", false) : ""}
          <div class="home-category-overlay" aria-hidden="true"></div>
          <div class="container home-category-content">
            <div class="home-category-copy">
              <h2 class="section-title">${escapeHtml(collection.name)}</h2>
              <p class="home-category-description">${escapeHtml(collection.description || "")}</p>
              <button class="btn-primary" data-open-col="${escapeHtml(collection.id)}">Vedi la raccolta</button>
            </div>
            ${galleryPhotos.length ? `
              <div class="home-category-gallery">
                ${galleryPhotos.map((photo) => `
                  <button class="home-category-photo" data-home-photo="${escapeHtml(photo.id)}" data-photo-collection="${escapeHtml(collection.id)}" aria-label="Apri la foto ${escapeHtml(photo.title || collection.name)}">
                    ${imageMarkup(photo.previewSrc || photo.src, photo.title || collection.name)}
                  </button>
                `).join("")}
              </div>
            ` : `<p class="home-category-empty">${background ? "Aggiungi altre foto alla raccolta per mostrarle qui." : `Le foto di ${escapeHtml(collection.name)} appariranno qui quando le aggiungerai.`}</p>`}
          </div>
        </div>
        <div class="home-category-band" aria-hidden="true"></div>
      </section>
    `;
  }

  function renderHome() {
    const collections = state.collections.filter((item) => item.id !== SLIDESHOW_ID);
    const firstAnchor = collections.length ? `home-${collections[0].id}` : "home-about";
    main.innerHTML = `
      <section class="hero-fullbleed">
        ${imageMarkup(state.home.heroImage, state.home.title, "hero-bg-img", false)}
        <div class="hero-scrim"></div>
        <div class="hero-content"><div class="container">
          <h1 class="display-title">${escapeHtml(state.home.title)}</h1>
          <p class="hero-statement">${escapeHtml(state.home.statement)}</p>
          <div class="hero-cta-row">
            <button class="btn-primary" data-go="contact">Parliamo del tuo progetto</button>
            <button class="btn-ghost" data-scroll-to="${escapeHtml(firstAnchor)}" style="color:#fff;">Scopri cosa posso fare</button>
          </div>
        </div></div>
      </section>
      <section class="section-block container home-about" id="home-about">
        <div class="home-about-photo">${imageMarkup(state.about.photo, "", "", true)}</div>
        <div class="home-about-copy"><p class="eyebrow">Chi sono</p>
          <h2 class="section-title">${escapeHtml(state.about.title)}</h2>
          <p class="about-text">${escapeHtml(state.about.bio)}</p>
          <p class="home-offer">${escapeHtml(state.home.offer || "")}</p>
        </div>
      </section>
      ${collections.map(renderHomeCategory).join("")}
      ${String(state.about.experience || "").trim() ? `
        <section class="section-block container home-experience">
          <p class="eyebrow">Esperienza</p><h2 class="section-title">Competenze e percorso</h2>
          <p class="about-text">${escapeHtml(state.about.experience)}</p>
        </section>` : ""}
      <section class="home-contact-cta container">
        <p class="eyebrow">Il prossimo servizio</p><h2 class="section-title">Il prossimo lavoro è il tuo.</h2>
        <p class="about-text">Raccontami cosa hai in mente: progettiamo insieme il servizio fotografico giusto per te.</p>
        <button class="btn-primary" data-go="contact">Contattami</button>
      </section>
    `;
    main.querySelectorAll("[data-go]").forEach((button) => button.addEventListener("click", () => navigate(button.dataset.go)));
    main.querySelectorAll("[data-scroll-to]").forEach((button) => button.addEventListener("click", () => {
      document.getElementById(button.dataset.scrollTo)?.scrollIntoView({ behavior: "smooth" });
    }));
    main.querySelectorAll("[data-open-col]").forEach((button) => button.addEventListener("click", () => navigate("collection-detail", button.dataset.openCol)));
    main.querySelectorAll("[data-home-photo]").forEach((button) => button.addEventListener("click", () => {
      const photos = state.photos.filter((photo) => photo.collectionId === button.dataset.photoCollection);
      const index = photos.findIndex((photo) => photo.id === button.dataset.homePhoto);
      if (index >= 0) openLightbox(photos, index);
    }));
  }

  function renderCollections() {
    main.innerHTML = `
      <section class="container page-spacer">
        <div class="section-header"><div><p class="eyebrow">Portfolio</p><h1 class="section-title">Alcuni Scatti</h1></div></div>
        <div class="collections-grid">
          ${state.collections.map((collection) => {
            const photo = collection.id === SLIDESHOW_ID
              ? state.photos[0]
              : state.photos.find((item) => item.collectionId === collection.id);
            return `
              <button class="collection-card" data-open-col="${escapeHtml(collection.id)}">
                <div class="collection-cover">${imageMarkup(photo?.previewSrc || photo?.src || state.home.heroImage, collection.name)}</div>
                <div class="collection-meta"><span class="collection-name">${escapeHtml(collection.name)}</span><span class="collection-count">${photosIn(collection).length} foto</span></div>
              </button>
            `;
          }).join("")}
        </div>
      </section>
    `;
    main.querySelectorAll("[data-open-col]").forEach((button) => button.addEventListener("click", () => navigate("collection-detail", button.dataset.openCol)));
  }

  function renderCollectionDetail() {
    const collection = state.collections.find((item) => item.id === collectionId) || state.collections[0];
    if (!collection) {
      main.innerHTML = `<section class="container page-spacer"><h1 class="section-title">Nessuna raccolta</h1></section>`;
      return;
    }
    const photos = photosIn(collection);
    if (collection.id === SLIDESHOW_ID) {
      slideshowPhotos = slideshowPhotos.filter((photo) => photos.some((item) => item.id === photo.id));
      slideshowPhotos.push(...photos.filter((photo) => !slideshowPhotos.some((item) => item.id === photo.id)));
      slideshowIndex = photos.length ? slideshowIndex % photos.length : 0;
      const currentPhoto = slideshowPhotos[slideshowIndex];
      const sourceCollection = currentPhoto && state.collections.find((item) => item.id === currentPhoto.collectionId);
      main.innerHTML = `
        <section class="fullscreen-slideshow" aria-label="Slideshow di tutte le foto">
          <div class="fullscreen-slideshow-toolbar">
            <button class="fullscreen-slideshow-exit" id="back-cols" type="button">← Portfolio</button>
            <span class="fullscreen-slideshow-counter">${photos.length ? `${slideshowIndex + 1} / ${photos.length}` : "0 foto"}</span>
          </div>
          ${currentPhoto ? `
            <div class="fullscreen-slideshow-stage">
              <figure class="fullscreen-slideshow-frame">
                ${imageMarkup(currentPhoto.src, currentPhoto.title || "Foto slideshow", "", false)}
                <figcaption class="fullscreen-slideshow-caption"><strong>${escapeHtml(currentPhoto.title || "")}</strong><span>${escapeHtml(sourceCollection?.name || "")}</span></figcaption>
              </figure>
              <button class="fullscreen-slideshow-nav previous" data-slideshow-step="-1" aria-label="Foto precedente">←</button>
              <button class="fullscreen-slideshow-nav next" data-slideshow-step="1" aria-label="Foto successiva">→</button>
            </div>
          ` : `<p class="form-hint">Non ci sono immagini nello slideshow.</p>`}
        </section>
      `;
      main.querySelector("#back-cols")?.addEventListener("click", () => navigate("collections"));
      main.querySelectorAll("[data-slideshow-step]").forEach((button) => button.addEventListener("click", () => stepSlideshow(Number(button.dataset.slideshowStep))));
      main.querySelector(".fullscreen-slideshow-frame img")?.addEventListener("click", () => openLightbox(slideshowPhotos, slideshowIndex));
      return;
    }

    const index = state.collections.findIndex((item) => item.id === collection.id);
    const previous = state.collections[(index - 1 + state.collections.length) % state.collections.length];
    const next = state.collections[(index + 1) % state.collections.length];
    main.innerHTML = `
      <section class="container page-spacer">
        <div class="section-header">
          <div><button class="btn-ghost btn-sm" id="back-cols" style="padding-left:0;">← Raccolte</button><h1 class="section-title">${escapeHtml(collection.name)}</h1></div>
          <div class="collection-switcher">
            <button class="collection-switch-btn" data-collection-step="-1" aria-label="Raccolta precedente: ${escapeHtml(previous.name)}">←</button>
            <span class="collection-count">${index + 1} / ${state.collections.length}</span>
            <button class="collection-switch-btn" data-collection-step="1" aria-label="Raccolta successiva: ${escapeHtml(next.name)}">→</button>
          </div>
        </div>
        <p class="collection-count">${photos.length} foto</p>
        ${photos.length ? `<div class="masonry-grid">${photos.map((photo, photoIndex) => `
          <article class="masonry-item" data-lb="${photoIndex}">
            ${imageMarkup(photo.previewSrc || photo.src, photo.title || "")}
            <div class="masonry-caption"><strong>${escapeHtml(photo.title || "")}</strong></div>
          </article>`).join("")}</div>` : `<p class="about-text">Questa raccolta non contiene immagini.</p>`}
      </section>
    `;
    main.querySelector("#back-cols")?.addEventListener("click", () => navigate("collections"));
    main.querySelectorAll("[data-collection-step]").forEach((button) => button.addEventListener("click", () => {
      const nextIndex = (index + Number(button.dataset.collectionStep) + state.collections.length) % state.collections.length;
      navigate("collection-detail", state.collections[nextIndex].id);
    }));
    main.querySelectorAll("[data-lb]").forEach((element) => element.addEventListener("click", () => openLightbox(photos, Number(element.dataset.lb))));
  }

  function renderAbout() {
    main.innerHTML = `
      <section class="container page-spacer"><div class="about-grid">
        <div class="about-photo">${imageMarkup(state.about.photo, "")}</div>
        <div><p class="eyebrow">Bio</p><h1 class="section-title">${escapeHtml(state.about.title)}</h1>
          <p class="about-text">${escapeHtml(state.about.bio)}</p>
          <ul class="tag-list">${state.collections.filter((item) => item.id !== SLIDESHOW_ID).map((item) => `<li>${escapeHtml(item.name)}</li>`).join("")}</ul>
        </div>
      </div></section>
    `;
  }

  function renderContact() {
    const instagram = instagramHref(state.contact.instagram);
    const phone = state.contact.phone ? state.contact.phone.replace(/[^\d+]/g, "") : "";
    const details = [
      state.contact.email ? `<a href="mailto:${escapeHtml(state.contact.email)}">Email: ${escapeHtml(state.contact.email)}</a>` : "",
      instagram ? `<a href="${escapeHtml(instagram)}" target="_blank" rel="noopener">Instagram: ${escapeHtml(state.contact.instagram)}</a>` : "",
      phone ? `<a href="tel:${escapeHtml(phone)}">Telefono: ${escapeHtml(state.contact.phone)}</a>` : "",
      state.contact.location ? `<span>${escapeHtml(state.contact.location)}</span>` : ""
    ].filter(Boolean);
    main.innerHTML = `
      <section class="container page-spacer"><div class="contact-grid">
        <div><p class="eyebrow">Contatti</p><h1 class="section-title">Parliamone</h1><div class="contact-details">${details.join("") || '<p class="about-text">I contatti saranno disponibili a breve.</p>'}</div></div>
        <form id="contact-form" class="form-stack">
          <div class="field"><label for="contact-name">Nome</label><input id="contact-name" name="name" type="text" autocomplete="name" required /></div>
          <div class="field"><label for="contact-email">Email</label><input id="contact-email" name="email" type="email" autocomplete="email" required /></div>
          <div class="field"><label for="contact-message">Messaggio</label><textarea id="contact-message" name="message" rows="4" required></textarea></div>
          <button class="btn-primary" type="submit">Invia richiesta via email</button>
        </form>
      </div></section>
    `;
    main.querySelector("#contact-form").addEventListener("submit", (event) => {
      event.preventDefault();
      if (!state.contact.email) {
        showToast("L'indirizzo email non è ancora stato configurato.");
        return;
      }
      const formData = new FormData(event.currentTarget);
      const name = String(formData.get("name") || "").trim();
      const email = String(formData.get("email") || "").trim();
      const message = String(formData.get("message") || "").trim();
      const subject = encodeURIComponent(`Richiesta dal portfolio: ${name}`);
      const body = encodeURIComponent(`Nome: ${name}\nEmail: ${email}\n\n${message}`);
      window.location.href = `mailto:${state.contact.email}?subject=${subject}&body=${body}`;
    });
  }

  function render() {
    document.body.classList.toggle("is-fullscreen-slideshow", view === "collection-detail" && collectionId === SLIDESHOW_ID);
    updateChrome();
    if (view === "home") renderHome();
    else if (view === "collections") renderCollections();
    else if (view === "collection-detail") renderCollectionDetail();
    else if (view === "about") renderAbout();
    else if (view === "contact") renderContact();
  }

  function navigate(nextView, nextCollectionId = null) {
    view = nextView;
    collectionId = nextCollectionId;
    if (view === "collection-detail" && collectionId === SLIDESHOW_ID) {
      slideshowPhotos = shuffled(photosIn(state.collections.find((item) => item.id === SLIDESHOW_ID)));
      slideshowIndex = 0;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    render();
  }

  function stepSlideshow(amount) {
    if (!slideshowPhotos.length) return;
    slideshowIndex = (slideshowIndex + amount + slideshowPhotos.length) % slideshowPhotos.length;
    render();
  }

  async function openLightbox(photos, index) {
    if (!photos.length) return;
    lightboxPhotos = photos;
    lightboxIndex = index;
    document.getElementById("lightbox").classList.remove("hidden");
    await updateLightbox();
  }

  async function updateLightbox() {
    const photo = lightboxPhotos[lightboxIndex];
    if (!photo) return;
    const request = ++lightboxRequest;
    const lightbox = document.getElementById("lightbox");
    const fullscreen = lightbox.classList.contains("is-photo-fullscreen");
    const image = document.getElementById("lightbox-img");
    const backdrop = photo.backdropSrc || photo.src;
    image.onerror = () => {
      if (request === lightboxRequest) showToast("Impossibile caricare questa immagine dal pacchetto.");
    };
    image.alt = photo.title || "";
    image.src = fullscreen ? photo.src : (photo.previewSrc || photo.src);
    document.getElementById("lightbox-blur-bg").style.backgroundImage = `url(${JSON.stringify(backdrop)})`;
    document.getElementById("lightbox-title").textContent = photo.title || "";
    document.getElementById("lightbox-meta").textContent = [photo.location, photo.year].filter(Boolean).join(" · ");
    document.getElementById("lightbox-counter").textContent = `${lightboxIndex + 1} / ${lightboxPhotos.length}`;
  }

  function stepLightbox(amount) {
    if (!lightboxPhotos.length) return;
    lightboxIndex = (lightboxIndex + amount + lightboxPhotos.length) % lightboxPhotos.length;
    updateLightbox();
  }

  function closeLightbox() {
    const lightbox = document.getElementById("lightbox");
    lightboxRequest++;
    lightbox.classList.add("hidden");
    lightbox.classList.remove("is-photo-fullscreen");
    document.getElementById("lightbox-fullscreen").setAttribute("aria-pressed", "false");
    if (document.fullscreenElement === lightbox) {
      document.exitFullscreen().catch((error) => console.error("Impossibile uscire dallo schermo intero.", error));
    }
  }

  function bind() {
    window.addEventListener("scroll", updateHeaderOverlay, { passive: true });
    document.getElementById("theme-toggle").addEventListener("click", () => {
      const theme = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", theme);
      try {
        localStorage.setItem(THEME_KEY, theme);
      } catch (error) {
        console.error("Impossibile salvare la preferenza del tema.", error);
      }
    });
    document.getElementById("nav-brand").addEventListener("click", (event) => {
      event.preventDefault();
      navigate("home");
    });
    document.querySelectorAll(".nav-link, .footer-link-btn").forEach((button) => {
      button.addEventListener("click", () => navigate(button.dataset.view));
    });
    document.getElementById("lightbox-close").addEventListener("click", closeLightbox);
    document.getElementById("lightbox-prev").addEventListener("click", () => stepLightbox(-1));
    document.getElementById("lightbox-next").addEventListener("click", () => stepLightbox(1));
    document.getElementById("lightbox-fullscreen").addEventListener("click", async () => {
      const lightbox = document.getElementById("lightbox");
      const enabled = !lightbox.classList.contains("is-photo-fullscreen");
      lightbox.classList.toggle("is-photo-fullscreen", enabled);
      document.getElementById("lightbox-fullscreen").setAttribute("aria-pressed", String(enabled));
      await updateLightbox();
      if (enabled && document.fullscreenEnabled && lightbox.requestFullscreen) {
        try {
          await lightbox.requestFullscreen();
        } catch (error) {
          console.error("Impossibile attivare lo schermo intero del browser.", error);
          showToast("Schermo intero del browser non disponibile; foto ingrandita.");
        }
      } else if (!enabled && document.fullscreenElement === lightbox) {
        try {
          await document.exitFullscreen();
        } catch (error) {
          console.error("Impossibile uscire dallo schermo intero del browser.", error);
          showToast("Impossibile uscire dallo schermo intero del browser.");
        }
      }
    });
    document.getElementById("lightbox").addEventListener("click", (event) => {
      if (event.target === event.currentTarget) closeLightbox();
    });
    document.addEventListener("fullscreenchange", () => {
      const lightbox = document.getElementById("lightbox");
      if (document.fullscreenElement !== lightbox) {
        const wasFullscreen = lightbox.classList.contains("is-photo-fullscreen");
        lightbox.classList.remove("is-photo-fullscreen");
        document.getElementById("lightbox-fullscreen").setAttribute("aria-pressed", "false");
        if (wasFullscreen && !lightbox.classList.contains("hidden")) updateLightbox();
      }
    });
    document.addEventListener("keydown", (event) => {
      if (!document.getElementById("lightbox").classList.contains("hidden")) {
        if (event.key === "Escape") closeLightbox();
        if (event.key === "ArrowLeft") stepLightbox(-1);
        if (event.key === "ArrowRight") stepLightbox(1);
        return;
      }
      if (view === "collection-detail" && collectionId === SLIDESHOW_ID) {
        if (event.key === "ArrowLeft") stepSlideshow(-1);
        if (event.key === "ArrowRight") stepSlideshow(1);
        if (event.key === "Escape") navigate("collections");
      }
    });
  }

  async function start() {
    let savedTheme = null;
    try {
      savedTheme = localStorage.getItem(THEME_KEY);
    } catch (error) {
      console.error("Impossibile leggere la preferenza del tema.", error);
    }
    document.documentElement.setAttribute("data-theme", savedTheme || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    bind();
    try {
      const response = await fetch("./data.json");
      if (!response.ok) throw new Error(`Lettura di data.json non riuscita (HTTP ${response.status}).`);
      state = await response.json();
      if (!state || !state.home || !state.about || !state.contact || !Array.isArray(state.collections) || !Array.isArray(state.photos)) {
        throw new Error("data.json non contiene dati portfolio validi.");
      }
      render();
    } catch (error) {
      console.error("Impossibile caricare il portfolio statico.", error);
      main.innerHTML = `<section class="container page-spacer"><h1 class="section-title">Portfolio non disponibile</h1><p class="about-text">${escapeHtml(error.message)}</p></section>`;
    }
  }

  start();
})();