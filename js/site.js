/*
 * Portfolio site — all content comes from content/*.json, edited through /admin/.
 * Nothing in this file needs to change to add photos, texts or projects.
 */
(() => {
  'use strict';

  const page = document.body.dataset.page;
  const $ = (sel, racine = document) => racine.querySelector(sel);

  const FICHIERS = {
    about: 'about.html',
    portfolio: 'index.html',
    costume: 'costume.html',
    hubcaps: 'hubcaps.html',
    miscellaneous: 'miscellaneous.html',
    contact: 'contact.html',
  };
  const GALERIES = ['portfolio', 'costume', 'hubcaps', 'miscellaneous'];
  const MENU_DEFAUT = [
    { libelle: 'About', page: 'about' },
    { libelle: 'Portfolio', page: 'portfolio' },
    { libelle: 'Costume', page: 'costume' },
    { libelle: 'Hubcaps', page: 'hubcaps' },
    { libelle: 'Miscellaneous', page: 'miscellaneous' },
    { libelle: 'Contact', page: 'contact' },
  ];

  /* ---------- Helpers ---------- */

  const esc = (v) =>
    String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Paths stay relative so the site also works in a sub-folder (GitHub Pages).
  const media = (chemin) => {
    if (!chemin) return '';
    if (/^(https?:)?\/\//i.test(chemin) || chemin.startsWith('data:')) return chemin;
    return chemin.replace(/^\/+/, '');
  };

  // Small versions of the imported photos (images/mini/index.json lists them with their size).
  let minis = {};
  const nomFichier = (chemin) => String(chemin || '').split('/').pop();
  const vignette = (chemin) => (minis[nomFichier(chemin)] ? `images/mini/${nomFichier(chemin)}` : media(chemin));
  const proportion = (chemin) => {
    const t = minis[nomFichier(chemin)];
    return t ? t[0] / t[1] : null;
  };

  const slug = (texte) =>
    String(texte ?? '')
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'untitled';

  const avecSlugs = (liste) => {
    const vus = new Map();
    return (liste || []).map((element) => {
      const base = slug(element.titre);
      const n = (vus.get(base) || 0) + 1;
      vus.set(base, n);
      return { ...element, slug: n === 1 ? base : `${base}-${n}` };
    });
  };

  const md = (texte) => {
    if (!texte) return '';
    if (window.marked) return window.marked.parse(String(texte));
    return String(texte)
      .split(/\n{2,}/)
      .map((p) => `<p>${esc(p).replace(/\n/g, '<br>')}</p>`)
      .join('');
  };

  const charger = async (chemin, defaut) => {
    try {
      const reponse = await fetch(chemin, { cache: 'no-cache' });
      if (!reponse.ok) throw new Error(`${chemin}: HTTP ${reponse.status}`);
      return await reponse.json();
    } catch (erreur) {
      if (defaut !== undefined) return defaut;
      throw erreur;
    }
  };

  /* ---------- Icons ---------- */

  const trace = (contenu) =>
    `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${contenu}</svg>`;
  const lettres = (texte) =>
    trace(`<rect x="3" y="3" width="18" height="18" rx="4"/><text x="12" y="16.2" text-anchor="middle" font-family="Questrial, sans-serif" font-size="11" fill="currentColor" stroke="none">${texte}</text>`);
  const ICONES = {
    instagram: trace('<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r=".6" fill="currentColor"/>'),
    facebook: trace('<path d="M14.5 8H16V5h-2.2A3.3 3.3 0 0 0 10.5 8.3V11H8v3h2.5v7h3v-7H16l.6-3h-3.1V8.6c0-.4.3-.6 1-.6z"/>'),
    tiktok: trace('<path d="M14 4v9.6a3.6 3.6 0 1 1-3.2-3.6"/><path d="M14 4c.3 2.3 1.9 3.9 4.2 4.1"/>'),
    youtube: trace('<rect x="2.5" y="6" width="19" height="12" rx="3.5"/><path d="M10.2 9.4v5.2l4.6-2.6z" fill="currentColor"/>'),
    etsy: lettres('E'),
    linkedin: lettres('in'),
    artstation: lettres('A'),
    email: trace('<rect x="3" y="5.5" width="18" height="13" rx="2"/><path d="m3.5 7 8.5 6.2L20.5 7"/>'),
    lien: trace('<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>'),
    loupePlus: trace('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M10.5 7.8v5.4M7.8 10.5h5.4"/>'),
    loupeMoins: trace('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M7.8 10.5h5.4"/>'),
  };

  const liensReseaux = (r) => {
    const liens = (r.reseaux || [])
      .filter((x) => x && x.url)
      .map((x) => ({ url: x.url, nom: x.reseau || 'lien' }));
    if (r.email) liens.push({ url: `mailto:${r.email}`, nom: 'email' });
    if (!liens.length) return '';
    return `<ul class="reseaux">${liens
      .map(
        (l) =>
          `<li><a href="${esc(l.url)}" aria-label="${esc(l.nom)}"${l.url.startsWith('http') ? ' target="_blank" rel="noopener"' : ''}>${ICONES[l.nom] || ICONES.lien}</a></li>`
      )
      .join('')}</ul>`;
  };

  /* ---------- Side column ---------- */

  const afficherColonne = (r) => {
    const menu = (r.menu && r.menu.length ? r.menu : MENU_DEFAUT).filter((e) => FICHIERS[e.page]);
    $('#colonne').innerHTML = `
      <div class="colonne__tete">
        <a class="marque" href="index.html">
          ${r.logo ? `<img src="${esc(media(r.logo))}" alt="${esc(r.nom_site)}">` : `<span>${esc(r.nom_site)}</span>`}
        </a>
        <button type="button" class="burger" aria-expanded="false" aria-controls="menu">
          <span class="burger__traits" aria-hidden="true"></span>
          <span class="sr">Menu</span>
        </button>
      </div>
      ${r.slogan ? `<p class="slogan">${esc(r.slogan)}</p>` : ''}
      <div id="menu" class="colonne__menu">
        <nav aria-label="Main">
          ${menu.map((e) => `<a href="${FICHIERS[e.page]}"${e.page === page ? ' aria-current="page"' : ''}>${esc(e.libelle)}</a>`).join('')}
        </nav>
        ${liensReseaux(r)}
      </div>
      <p class="copyright">${esc(r.copyright || '')}</p>`;

    // Small screens: the links stay in a bar fixed at the bottom, the copyright closes the page.
    const pied = $('#pied');
    pied.innerHTML = liensReseaux(r);
    pied.classList.toggle('pied--liens', Boolean(pied.firstChild));
    if (r.copyright) pied.insertAdjacentHTML('beforebegin', `<p class="mention copyright">${esc(r.copyright)}</p>`);

    const burger = $('.burger');
    burger.addEventListener('click', () => {
      const ouvert = burger.getAttribute('aria-expanded') === 'true';
      burger.setAttribute('aria-expanded', String(!ouvert));
      $('#menu').classList.toggle('colonne__menu--ouvert', !ouvert);
    });
  };

  const appliquerApparence = async (r) => {
    const style = document.documentElement.style;
    const couleurs = { '--fond': r.couleur_fond, '--colonne': r.couleur_colonne, '--texte': r.couleur_texte, '--accent': r.couleur_accent };
    Object.entries(couleurs).forEach(([variable, valeur]) => {
      if (/^#[0-9a-f]{3,8}$/i.test(valeur || '')) style.setProperty(variable, valeur);
    });
    if (r.slogan) {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = `${r.nom_site} — ${r.slogan}`;
      document.head.append(meta);
    }
    // Font of the name (Sifonn): the file is uploaded from the admin. Everything else is Questrial.
    if (r.police_nom && window.FontFace) {
      try {
        const police = new FontFace('Sifonn', `url("${media(r.police_nom)}")`);
        document.fonts.add(await police.load());
      } catch (erreur) {
        console.warn('The font of the name could not be loaded', erreur);
      }
    }
  };

  /* ---------- Galleries ---------- */

  const afficherGalerie = (g) => {
    const projets = avecSlugs(g.projets)
      .map((p) => {
        // Finished piece first, then the making-of photos.
        const finales = [p.photo, ...(p.photos || [])].filter(Boolean);
        return { ...p, images: [...finales, ...(p.photos_fabrication || []).filter(Boolean)], nbFinales: finales.length };
      })
      .filter((p) => p.images.length);
    const carree = g.mise_en_page === 'grille';

    const contenu = $('#contenu');
    contenu.innerHTML = `
      <h1 class="sr">${esc(g.titre)}</h1>
      ${g.introduction ? `<div class="texte introduction">${md(g.introduction)}</div>` : ''}
      ${projets.length ? `<div class="mosaique${carree ? ' mosaique--carree' : ''}"></div>` : '<p class="vide">Nothing here yet.</p>'}`;
    if (!projets.length) return;

    const tuiles = projets.map((p, i) => {
      const a = document.createElement('a');
      a.className = 'tuile';
      a.href = `#${p.slug}`;
      a.style.animationDelay = `${Math.min(i, 14) * 40}ms`;
      const r = proportion(p.images[0]);
      a.innerHTML = `
        <img src="${esc(vignette(p.images[0]))}" alt="${esc(p.titre)}" loading="lazy" decoding="async"${r ? ` style="aspect-ratio:${r.toFixed(4)}"` : ' class="tuile__inconnue"'}>
        <span class="tuile__legende"><strong>${esc(p.titre)}</strong>${p.sous_titre ? `<span>${esc(p.sous_titre)}</span>` : ''}</span>
        ${p.images.length > 1 ? `<span class="tuile__nb" aria-label="${p.images.length} photos">${p.images.length}</span>` : ''}`;
      const img = $('img', a);
      if (!r) img.addEventListener('load', () => img.classList.remove('tuile__inconnue'), { once: true });
      a.addEventListener('click', (e) => {
        e.preventDefault();
        vue.ouvrir(i, 0);
      });
      return { a, hauteur: carree ? 1 : 1 / (r || 0.8) };
    });

    // Masonry: each tile goes to the currently shortest column, so the reading order stays natural.
    const mosaique = $('.mosaique', contenu);
    let nbColonnes = 0;
    const disposer = () => {
      const n = Math.max(2, Math.min(4, Math.floor(mosaique.clientWidth / 260)));
      if (n === nbColonnes) return;
      nbColonnes = n;
      const colonnes = Array.from({ length: n }, () => {
        const c = document.createElement('div');
        c.className = 'mosaique__colonne';
        return c;
      });
      const hauteurs = new Array(n).fill(0);
      tuiles.forEach((t) => {
        const k = hauteurs.indexOf(Math.min(...hauteurs));
        colonnes[k].append(t.a);
        hauteurs[k] += t.hauteur + 0.05;
      });
      mosaique.replaceChildren(...colonnes);
    };
    disposer();
    new ResizeObserver(disposer).observe(mosaique);

    const vue = visionneuse(projets);
    vue.synchroniser();
  };

  // "Article" viewer: thumbnails of the project, its text, and the selected photo in large.
  const visionneuse = (projets) => {
    const el = document.createElement('div');
    el.className = 'article';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.innerHTML = `
      <button type="button" class="article__fermer" aria-label="Close">×</button>
      <div class="article__vignettes"></div>
      <div class="article__texte"></div>
      <div class="article__scene">
        <button type="button" class="article__nav article__nav--prec" aria-label="Previous image">‹</button>
        <img class="article__image" alt="">
        <button type="button" class="article__nav article__nav--suiv" aria-label="Next image">›</button>
        <button type="button" class="article__loupe"></button>
      </div>`;
    document.body.append(el);

    const image = $('.article__image', el);
    const scene = $('.article__scene', el);
    const loupe = $('.article__loupe', el);
    const zoneVignettes = $('.article__vignettes', el);
    const zoneTexte = $('.article__texte', el);
    zoneTexte.tabIndex = -1;

    const zoomer = (actif) => {
      image.classList.toggle('article__image--zoom', actif);
      scene.classList.toggle('article__scene--zoom', actif);
      loupe.setAttribute('aria-label', actif ? 'Zoom out' : 'Zoom in');
      loupe.setAttribute('aria-pressed', String(actif));
      loupe.innerHTML = actif ? ICONES.loupeMoins : ICONES.loupePlus;
    };
    const zoome = () => image.classList.contains('article__image--zoom');

    // Up to 6 other projects of the page, starting with the next one.
    const autres = (pi) => {
      const n = Math.min(6, projets.length - 1);
      if (n < 1) return '';
      return `<nav class="article__autres" aria-label="More"><h3>More</h3><div class="article__autres-liste">${Array.from({ length: n }, (_, i) => (pi + 1 + i) % projets.length)
        .map((i) => `<a href="#${esc(projets[i].slug)}" data-pi="${i}"><img src="${esc(vignette(projets[i].images[0]))}" alt="" loading="lazy"><span>${esc(projets[i].titre)}</span></a>`)
        .join('')}</div></nav>`;
    };
    const boutonVignette = (s, j) => {
      const r = proportion(s);
      return `<button type="button" data-k="${j}" aria-label="Photo ${j + 1}"><img src="${esc(vignette(s))}" alt="" loading="lazy"${r ? ` style="aspect-ratio:${r.toFixed(4)}"` : ''}></button>`;
    };
    const plat = [];
    projets.forEach((p, pi) => p.images.forEach((src, k) => plat.push({ pi, k, src })));
    $('.article__scene', el).classList.toggle('article__scene--seule', plat.length < 2);

    let pos = 0;
    let projetAffiche = -1;
    let pousse = false;
    let dernierFocus = null;

    const montrer = (n, historique = 'replace') => {
      pos = (n + plat.length) % plat.length;
      const { pi, k, src } = plat[pos];
      const p = projets[pi];

      if (pi !== projetAffiche) {
        projetAffiche = pi;
        el.setAttribute('aria-label', p.titre);
        el.classList.toggle('article--seul', p.images.length < 2);
        zoneTexte.innerHTML = `
          ${p.sous_titre ? `<p class="surtitre">${esc(p.sous_titre)}</p>` : ''}
          <h2>${esc(p.titre)}</h2>
          ${p.texte ? `<div class="texte">${md(p.texte)}</div>` : ''}
          <p class="article__compteur"></p>
          ${autres(pi)}`;
        const fabrication = p.images.slice(p.nbFinales);
        zoneVignettes.innerHTML = `<div class="article__liste">${p.images.slice(0, p.nbFinales).map(boutonVignette).join('')}</div>${
          fabrication.length
            ? `<h3 class="article__section">In the workshop</h3><div class="article__liste">${fabrication.map((s, j) => boutonVignette(s, j + p.nbFinales)).join('')}</div>`
            : ''
        }`;
        zoneTexte.scrollTop = 0;
        zoneVignettes.scrollTop = 0;
        zoneVignettes.scrollLeft = 0;
      }

      zoomer(false);
      image.src = media(src);
      image.alt = p.images.length > 1 ? `${p.titre} — photo ${k + 1}` : p.titre;
      $('.article__compteur', el).textContent =
        p.images.length > 1 ? `${k + 1} / ${p.images.length}${k >= p.nbFinales ? ' · In the workshop' : ''}` : '';
      zoneVignettes.querySelectorAll('button').forEach((b) => {
        const actif = Number(b.dataset.k) === k;
        b.classList.toggle('actif', actif);
        if (actif) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      });

      const hash = `#${p.slug}${k ? `/${k + 1}` : ''}`;
      if (hash !== location.hash) history[historique === 'push' ? 'pushState' : 'replaceState'](null, '', hash);

      const suivante = plat[(pos + 1) % plat.length];
      if (suivante) new Image().src = media(suivante.src);
    };

    const afficher = () => {
      if (!el.hidden) return;
      dernierFocus = document.activeElement;
      el.hidden = false;
      document.documentElement.classList.add('article-ouvert');
      $('#contenu').inert = true;
    };

    const ouvrir = (pi, k) => {
      afficher();
      pousse = true;
      montrer(plat.findIndex((x) => x.pi === pi && x.k === k), 'push');
      $('.article__fermer', el).focus();
    };

    const fermer = (majHistorique = true) => {
      if (el.hidden) return;
      el.hidden = true;
      projetAffiche = -1;
      document.documentElement.classList.remove('article-ouvert');
      $('#contenu').inert = false;
      if (majHistorique) {
        if (pousse) history.back();
        else history.replaceState(null, '', location.pathname + location.search);
      }
      pousse = false;
      if (dernierFocus && dernierFocus.focus) dernierFocus.focus();
    };

    // Opens / closes according to the address (#project or #project/3): direct links and the Back button.
    const synchroniser = () => {
      const m = decodeURIComponent(location.hash.slice(1)).match(/^(.+?)(?:\/(\d+))?$/);
      const pi = m ? projets.findIndex((p) => p.slug === m[1]) : -1;
      if (pi < 0) return fermer(false);
      const k = Math.min(Math.max((Number(m[2]) || 1) - 1, 0), projets[pi].images.length - 1);
      pousse = false; // reached through the address bar or Back/Forward: closing must not go back in history
      afficher();
      montrer(plat.findIndex((x) => x.pi === pi && x.k === k));
    };
    window.addEventListener('popstate', synchroniser);

    $('.article__fermer', el).addEventListener('click', () => fermer());
    $('.article__nav--prec', el).addEventListener('click', () => montrer(pos - 1));
    $('.article__nav--suiv', el).addEventListener('click', () => montrer(pos + 1));
    zoneVignettes.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (b) montrer(pos - plat[pos].k + Number(b.dataset.k));
    });
    zoneTexte.addEventListener('click', (e) => {
      const a = e.target.closest('a[data-pi]');
      if (!a) return;
      e.preventDefault();
      montrer(plat.findIndex((x) => x.pi === Number(a.dataset.pi) && x.k === 0));
      el.scrollTop = 0;
      zoneTexte.focus({ preventScroll: true });
    });
    document.addEventListener('keydown', (e) => {
      if (el.hidden) return;
      if (e.key === 'Escape') fermer();
      if (e.key === 'ArrowLeft') montrer(pos - 1);
      if (e.key === 'ArrowRight') montrer(pos + 1);
    });

    // Click on the large photo (or on the magnifier) = zoom in, move to explore, click again = zoom out.
    const viser = (e) => {
      const b = scene.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * 100;
      const y = ((e.clientY - b.top) / b.height) * 100;
      image.style.transformOrigin = `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`;
    };
    image.addEventListener('click', (e) => {
      viser(e);
      zoomer(!zoome());
    });
    loupe.addEventListener('click', () => {
      if (!zoome()) image.style.transformOrigin = '50% 50%';
      zoomer(!zoome());
    });
    scene.addEventListener('mousemove', (e) => {
      if (zoome() && e.target !== loupe && !loupe.contains(e.target)) viser(e);
    });
    scene.addEventListener('touchmove', (e) => {
      if (!zoome()) return;
      e.preventDefault();
      viser(e.touches[0]);
    }, { passive: false });

    // Swipe left / right on touch screens.
    let departX = null;
    scene.addEventListener('touchstart', (e) => { departX = e.touches[0].clientX; }, { passive: true });
    scene.addEventListener('touchend', (e) => {
      if (departX === null || zoome()) return;
      const dx = e.changedTouches[0].clientX - departX;
      departX = null;
      if (Math.abs(dx) > 50) montrer(pos + (dx < 0 ? 1 : -1));
    });

    return { ouvrir, synchroniser };
  };

  /* ---------- Other pages ---------- */

  const afficherAbout = (a) => {
    const photos = (a.photos || []).filter(Boolean);
    $('#contenu').innerHTML = `
      <section class="page">
        <h1>${esc(a.titre || 'About')}</h1>
        <div class="texte">${md(a.texte)}</div>
        ${
          photos.length
            ? `<div class="about__photos">${photos
                .map((p) => `<img src="${esc(media(p))}" alt="" loading="lazy"${proportion(p) ? ` style="aspect-ratio:${proportion(p).toFixed(4)}"` : ''}>`)
                .join('')}</div>`
            : ''
        }
      </section>`;
  };

  const afficherContact = (c, r) => {
    $('#contenu').innerHTML = `
      <section class="page page--contact">
        <div class="contact__intro">
          <h1>${esc(c.titre || 'Contact')}</h1>
          <div class="texte">${md(c.texte)}</div>
          ${r.email ? `<p class="contact__email"><a href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>` : ''}
          ${liensReseaux({ reseaux: r.reseaux })}
        </div>
        <form class="formulaire" novalidate>
          <div class="formulaire__rang">
            <label>First name <input type="text" name="first_name" autocomplete="given-name" required></label>
            <label>Last name <input type="text" name="last_name" autocomplete="family-name" required></label>
          </div>
          <label>Email <input type="email" name="email" autocomplete="email" required></label>
          <label>Subject <input type="text" name="subject" required></label>
          <label>Message <textarea name="message" rows="7" required></textarea></label>
          <input type="text" name="_gotcha" class="sr" tabindex="-1" autocomplete="off" aria-hidden="true">
          <button type="submit" class="bouton">Send</button>
          <p class="formulaire__etat" role="status"></p>
        </form>
      </section>`;

    const formulaire = $('.formulaire');
    const etat = $('.formulaire__etat');
    const dire = (texte, erreur = false) => {
      etat.textContent = texte;
      etat.classList.toggle('formulaire__etat--erreur', erreur);
    };

    formulaire.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!formulaire.checkValidity()) {
        formulaire.reportValidity();
        return;
      }
      const d = Object.fromEntries(new FormData(formulaire));
      if (d._gotcha) return; // filled by robots only

      if (r.formulaire_url) {
        const bouton = $('button', formulaire);
        bouton.disabled = true;
        dire('Sending…');
        try {
          const reponse = await fetch(r.formulaire_url, { method: 'POST', headers: { Accept: 'application/json' }, body: new FormData(formulaire) });
          if (!reponse.ok) throw new Error(`HTTP ${reponse.status}`);
          formulaire.reset();
          dire(c.message_envoye || 'Thank you! Your message has been sent.');
        } catch (erreur) {
          console.error(erreur);
          dire('Sorry, the message could not be sent. Please try again later.', true);
        }
        bouton.disabled = false;
      } else if (r.email) {
        // No form service configured: open the visitor's mail app with the message ready to send.
        const corps = `${d.message}\n\n${d.first_name} ${d.last_name}\n${d.email}`;
        location.href = `mailto:${r.email}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(corps)}`;
        dire('Your mail app should open with your message ready to send.');
      } else {
        dire('The contact form is not set up yet.', true);
      }
    });
  };

  const activerRetourHaut = () => {
    // "↑ Back to top" link at the very end of the pages that are long enough to scroll.
    const contenu = $('#contenu');
    const dernier = contenu.lastElementChild;
    if (!dernier) return;
    const p = document.createElement('p');
    p.className = 'haut';
    p.hidden = true;
    p.innerHTML = '<button type="button">↑ Back to top</button>';
    $('button', p).addEventListener('click', () => {
      const doux = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: doux ? 'smooth' : 'auto' });
      contenu.focus({ preventScroll: true });
    });
    contenu.append(p);
    const maj = () => { p.hidden = dernier.getBoundingClientRect().bottom + window.scrollY < window.innerHeight * 1.3; };
    new ResizeObserver(maj).observe(dernier);
    maj();
  };

  /* ---------- Start ---------- */

  const demarrer = async () => {
    const contenu = $('#contenu');
    try {
      const [r, manifeste] = await Promise.all([charger('content/reglages.json'), charger('images/mini/index.json', {})]);
      minis = manifeste;
      document.title = r.nom_site;
      await appliquerApparence(r);
      afficherColonne(r);

      const donnees = await charger(`content/${FICHIERS[page] ? page : 'portfolio'}.json`);
      if (page !== 'portfolio' && donnees.titre) document.title = `${donnees.titre} — ${r.nom_site}`;

      if (GALERIES.includes(page)) afficherGalerie(donnees);
      else if (page === 'about') afficherAbout(donnees);
      else if (page === 'contact') afficherContact(donnees, r);

      contenu.querySelectorAll('.texte img').forEach((img) => {
        img.setAttribute('src', media(img.getAttribute('src')));
        img.loading = 'lazy';
      });
      activerRetourHaut();
    } catch (erreur) {
      console.error(erreur);
      contenu.innerHTML = `<section class="page"><h1>The site could not load</h1><p>Please try again in a moment. (${esc(erreur.message)})</p></section>`;
    }
  };

  demarrer();
})();
