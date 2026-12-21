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
  // Portfolio and Hubcaps: the photo alone in large, no text, no titles on the tiles.
  // Costume and Miscellaneous: "article" with thumbnails, photo in the centre and text on the right.
  const SIMPLES = ['portfolio', 'hubcaps'];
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

  // "Cliquable" switches of the admin: field `x` becomes a link to `x_lien` when `x_cliquable` is on.
  // An http(s) address opens in a new tab; a page of the site (about.html) or a mailto: opens in place.
  const ouvre = (url) => (/^https?:/i.test(url) ? ' target="_blank" rel="noopener"' : '');
  const lienChamp = (o, cle, { actif = false, parDefaut = '' } = {}) => {
    const coche = o[`${cle}_cliquable`];
    if (!(coche === undefined ? actif : coche === true)) return '';
    return String(o[`${cle}_lien`] || '').trim() || parDefaut || '';
  };
  // "Lignes supplémentaires" lists of the admin (+ button): each line has a text, a switch and a link.
  const lignesLibres = (liste, classe) => (Array.isArray(liste) ? liste : [])
    .filter((l) => l && String(l.texte || '').trim())
    .map((l) => `<p class="${classe}">${enLien(esc(l.texte), l.cliquable === true ? String(l.lien || '').trim() : '')}</p>`)
    .join('');
  const enLien = (html, url, classe = 'lien-champ') =>
    (url ? `<a${classe ? ` class="${classe}"` : ''} href="${esc(url)}"${ouvre(url)}>${html}</a>` : html);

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
  const ICONES = {
    loupePlus: trace('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M10.5 7.8v5.4M7.8 10.5h5.4"/>'),
    loupeMoins: trace('<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M7.8 10.5h5.4"/>'),
  };

  // Network logos, drawn in black on a 24×24 grid: they are cut out of a round badge (see pastille).
  const lettres = (texte) =>
    `<text x="12" y="16.3" text-anchor="middle" font-family="Questrial, sans-serif" font-size="11" fill="#000" stroke="none">${texte}</text>`;
  const LOGOS = {
    instagram: '<rect x="4" y="4" width="16" height="16" rx="4.8"/><circle cx="12" cy="12" r="3.8"/><circle cx="16.6" cy="7.4" r=".9" fill="#000" stroke="none"/>',
    facebook: '<path d="M14.5 8H16V5h-2.2A3.3 3.3 0 0 0 10.5 8.3V11H8v3h2.5v7h3v-7H16l.6-3h-3.1V8.6c0-.4.3-.6 1-.6z" fill="#000" stroke="none"/>',
    tiktok: '<path d="M14 4v9.6a3.6 3.6 0 1 1-3.2-3.6"/><path d="M14 4c.3 2.3 1.9 3.9 4.2 4.1"/>',
    youtube: '<rect x="3" y="6.5" width="18" height="11" rx="3.4"/><path d="M10.3 9.5v5l4.3-2.5z" fill="#000"/>',
    email: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="m4.5 7.5 7.5 5.6 7.5-5.6"/>',
    pdf: '<path d="M7 3.5h7l4 4v13H7z"/><path d="M14 3.5v4h4"/><text x="12.5" y="17.4" text-anchor="middle" font-family="Questrial, sans-serif" font-size="5.4" font-weight="700" fill="#000" stroke="none">PDF</text>',
    etsy: lettres('E'),
    linkedin: lettres('in'),
    artstation: lettres('A'),
    lien: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  };
  const LIBELLES = { instagram: 'Instagram', facebook: 'Facebook', tiktok: 'TikTok', youtube: 'YouTube', email: 'Email', pdf: 'Download my portfolio (PDF)', etsy: 'Etsy', linkedin: 'LinkedIn', artstation: 'ArtStation', lien: 'Link' };

  // Round badge with the logo cut out of it: the colour behind the badge shows through the logo.
  let nbMasques = 0;
  const pastille = (nom) => {
    const id = `logo-${(nbMasques += 1)}`;
    return `<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true" focusable="false"><mask id="${id}"><rect width="40" height="40" fill="#fff"/><g transform="translate(8 8)" fill="none" stroke="#000" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${LOGOS[nom] || LOGOS.lien}</g></mask><circle cx="20" cy="20" r="20" fill="currentColor" mask="url(#${id})"/></svg>`;
  };

  const liensReseaux = (r) => {
    const liens = (r.reseaux || [])
      .filter((x) => x && x.url)
      .map((x) => {
        const nom = LOGOS[x.reseau] ? x.reseau : 'lien';
        const url = String(x.url).trim();
        return { nom, url: nom === 'email' && !/^mailto:/i.test(url) ? `mailto:${url}` : url };
      });
    if (r.email && !liens.some((l) => l.nom === 'email')) liens.push({ url: `mailto:${r.email}`, nom: 'email' });
    if (r.portfolio_pdf) liens.push({ url: media(r.portfolio_pdf), nom: 'pdf' });
    if (!liens.length) return '';
    return `<ul class="reseaux">${liens
      .map((l) => {
        const telechargement = l.nom === 'pdf' ? ` download="${esc(nomFichier(l.url))}"` : '';
        const nouvelOnglet = !telechargement && /^https?:/i.test(l.url);
        return `<li><a class="reseau" href="${esc(l.url)}" aria-label="${esc(LIBELLES[l.nom])}" title="${esc(LIBELLES[l.nom])}"${telechargement}${nouvelOnglet ? ' target="_blank" rel="noopener"' : ''}>${pastille(l.nom)}</a></li>`;
      })
      .join('')}</ul>`;
  };

  /* ---------- Side column ---------- */

  const afficherColonne = (r) => {
    const menu = (r.menu && r.menu.length ? r.menu : MENU_DEFAUT).filter((e) => FICHIERS[e.page]);
    // One of the drawings, picked at random on each page, never the one shown just before.
    const dessins = [...new Set([...(r.dessins || []), r.logo].filter(Boolean))];
    let precedent = null;
    try { precedent = localStorage.getItem('dessin'); } catch (e) { /* storage blocked */ }
    const choix = dessins.length > 1 ? dessins.filter((d) => d !== precedent) : dessins;
    const dessin = choix[Math.floor(Math.random() * choix.length)];
    try { if (dessin) localStorage.setItem('dessin', dessin); } catch (e) { /* storage blocked */ }
    const lignes = String(r.nom_site || '').trim().split(/\s+/);
    // Name, job, handle and copyright: each can be made a link from the admin.
    const insta = ((r.reseaux || []).find((l) => l.reseau === 'instagram' && l.url) || {}).url;
    const ligne = (classe, texte, url) => (texte ? `<p class="${classe}">${enLien(esc(texte), url)}</p>` : '');
    const lienNom = lienChamp(r, 'nom', { actif: true, parDefaut: 'index.html' });
    const metier = ligne('metier', r.slogan, lienChamp(r, 'slogan'));
    const pseudo = ligne('pseudo', r.pseudo, lienChamp(r, 'pseudo', { actif: true, parDefaut: insta }));
    const copyright = enLien(esc(r.copyright || ''), r.copyright ? lienChamp(r, 'copyright') : '');
    const nom = lignes.map((l) => `<span>${esc(l)}</span>`).join('');
    $('#colonne').innerHTML = `
      <div class="colonne__tete">
        ${lienNom
          ? `<a class="marque" href="${esc(lienNom)}"${ouvre(lienNom)} aria-label="${esc(r.nom_site)}">${nom}</a>`
          : `<div class="marque">${nom}</div>`}
        ${dessin ? `<img class="dessin" src="${esc(media(dessin))}" alt="">` : ''}
        <button type="button" class="burger" aria-expanded="false" aria-controls="menu">
          <span class="burger__traits" aria-hidden="true"></span>
          <span class="sr">Menu</span>
        </button>
      </div>
      ${metier}
      ${pseudo}
      ${lignesLibres(r.lignes, 'ligne-colonne')}
      <nav id="menu" class="colonne__menu" aria-label="Main">
        ${menu.map((e) => `<a href="${FICHIERS[e.page]}"${e.page === page ? ' aria-current="page"' : ''}>${esc(e.libelle)}</a>`).join('')}
      </nav>
      ${liensReseaux(r)}
      <div id="intro-colonne" class="colonne__intro texte" hidden></div>
      <div id="contexte" class="colonne__contexte"></div>
      <p class="copyright">${copyright}</p>`;

    // Small screens: the column becomes a banner, the copyright closes the page.
    if (r.copyright) $('#pied').innerHTML = `<p class="copyright">${copyright}</p>`;

    const burger = $('.burger');
    const ouvrirMenu = (ouvert) => {
      burger.setAttribute('aria-expanded', String(ouvert));
      $('#menu').classList.toggle('colonne__menu--ouvert', ouvert);
    };
    burger.addEventListener('click', () => ouvrirMenu(burger.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', (e) => {
      if (!e.target.closest('#menu, .burger')) ouvrirMenu(false);
    });
  };

  const appliquerApparence = async (r) => {
    const style = document.documentElement.style;
    const couleurs = {
      '--fond': r.couleur_fond,
      '--colonne': r.couleur_colonne,
      '--texte': r.couleur_texte,
      '--accent': r.couleur_accent,
    };
    Object.entries(couleurs).forEach(([variable, valeur]) => {
      if (/^#[0-9a-f]{3,8}$/i.test(valeur || '')) style.setProperty(variable, valeur);
    });
    if (r.slogan) {
      const meta = document.createElement('meta');
      meta.name = 'description';
      meta.content = `${r.nom_site} — ${r.slogan}`;
      document.head.append(meta);
    }
    // Font of the name: Questrial, unless another font file is uploaded from the admin. Everything else is Questrial too.
    if (r.police_nom && window.FontFace) {
      try {
        const police = new FontFace('Police du nom', `url("${media(r.police_nom)}")`);
        document.fonts.add(await police.load());
      } catch (erreur) {
        console.warn('The font of the name could not be loaded', erreur);
      }
    }
  };

  /* ---------- Galleries ---------- */

  // Portfolio: "More" leads to the page of the project, found through its photo (or its title)
  // in the other galleries. Nothing to fill in the admin.
  const chargerLiensProjets = async () => {
    const parPhoto = new Map();
    const parTitre = new Map();
    const galeries = ['costume', 'miscellaneous', 'hubcaps'];
    const donnees = await Promise.all(galeries.map((g) => charger(`content/${g}.json`, null)));
    donnees.forEach((d, i) => {
      if (!d) return;
      avecSlugs(d.projets).forEach((p) => {
        const lien = `${FICHIERS[galeries[i]]}#${p.slug}`;
        [p.photo, ...(p.photos || []), ...(p.photos_fabrication || [])].filter(Boolean).forEach((f) => {
          if (!parPhoto.has(nomFichier(f))) parPhoto.set(nomFichier(f), lien);
        });
        if (!parTitre.has(slug(p.titre))) parTitre.set(slug(p.titre), lien);
      });
    });
    return (p) => parPhoto.get(nomFichier(p.photo)) || parTitre.get(slug(p.titre)) || '';
  };

  // "Hubcap 07" → "07". No number (Fern, 2021, Exhibition…): the title is shown instead.
  const numero = (titre) => {
    const m = String(titre || '').match(/(?:^|\D)(\d{1,3})(?:\D|$)/);
    return m ? m[1].padStart(2, '0') : '';
  };

  const afficherGalerie = (g, lienProjet) => {
    const simple = SIMPLES.includes(page);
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
      ${g.introduction ? `<div class="texte introduction${simple ? ' introduction--colonne' : ''}">${md(g.introduction)}</div>` : ''}
      ${projets.length ? `<div class="mosaique${carree ? ' mosaique--carree' : ''}"></div>` : '<p class="vide">Nothing here yet.</p>'}`;
    // Portfolio, Hubcaps: the introduction sits in the column, above the details of the photo (under the banner on a phone).
    const introColonne = $('#intro-colonne');
    if (simple && g.introduction && introColonne) {
      introColonne.innerHTML = md(g.introduction);
      introColonne.hidden = false;
    }
    if (!projets.length) return;

    const tuiles = projets.map((p, i) => {
      const a = document.createElement('a');
      a.className = 'tuile';
      a.href = `#${p.slug}`;
      a.style.animationDelay = `${Math.min(i, 14) * 40}ms`;
      const r = proportion(p.images[0]);
      a.innerHTML = `
        <img src="${esc(vignette(p.images[0]))}" alt="${esc(p.titre)}" loading="lazy" decoding="async"${r ? ` style="aspect-ratio:${r.toFixed(4)}"` : ' class="tuile__inconnue"'}>
        ${simple ? '' : `<span class="tuile__legende"><strong>${esc(p.titre)}</strong>${p.sous_titre ? `<span>${esc(p.sous_titre)}</span>` : ''}</span>`}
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

    const vue = visionneuse(projets, { simple, lienProjet });
    vue.synchroniser();
  };

  // Large view of the photos.
  // - simple (Portfolio, Hubcaps): the photo alone; title / "More" / number at the bottom of the column.
  // - project (Costume, Miscellaneous): thumbnails, the photo in the centre, the text on the right,
  //   and the "Previous / Next project" buttons at the bottom of the column.
  // On a phone the column is a banner: these details go under the photo instead.
  const visionneuse = (projets, { simple, lienProjet }) => {
    const el = document.createElement('div');
    el.className = `article ${simple ? 'article--simple' : 'article--projet'}`;
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.innerHTML = `
      <button type="button" class="article__fermer" aria-label="Close">×</button>
      <div class="article__scene">
        <button type="button" class="article__nav article__nav--prec" aria-label="Previous image">‹</button>
        <img class="article__image" alt="">
        <button type="button" class="article__nav article__nav--suiv" aria-label="Next image">›</button>
        <button type="button" class="article__loupe"></button>
      </div>
      ${simple ? '' : '<div class="article__vignettes"></div><div class="article__texte" tabindex="-1"></div>'}
      <div class="article__infos"></div>`;
    document.body.append(el);

    const image = $('.article__image', el);
    const scene = $('.article__scene', el);
    const loupe = $('.article__loupe', el);
    const zoneVignettes = $('.article__vignettes', el);
    const zoneTexte = $('.article__texte', el);
    const infos = $('.article__infos', el);
    const contexte = $('#contexte');
    // Touch screens: swipe to change photo and pinch to zoom, no buttons on the photo.
    const tactile = window.matchMedia('(pointer: coarse)');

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
      return `<button type="button" data-k="${j}" aria-label="Photo ${j + 1}" style="order:${j}"><img src="${esc(vignette(s))}" alt="" loading="lazy"${r ? ` style="aspect-ratio:${r.toFixed(4)}"` : ''}></button>`;
    };

    // Two staggered stacks (photos of different shapes), each photo going to the shorter stack.
    const listeVignettes = (sources, depart) => {
      const piles = [[], []];
      const hauteurs = [0, 0];
      sources.forEach((s, j) => {
        const c = hauteurs[0] <= hauteurs[1] + 0.01 ? 0 : 1;
        piles[c].push(boutonVignette(s, j + depart));
        hauteurs[c] += 1 / (proportion(s) || 1) + 0.06;
      });
      return `<div class="article__liste">${piles.map((pile) => `<div class="article__pile">${pile.join('')}</div>`).join('')}</div>`;
    };

    // Details shown at the bottom of the column (and under the photo on a phone).
    const details = (pi) => {
      const p = projets[pi];
      const lienTitre = lienChamp(p, 'titre');
      const titre = `<p class="contexte__titre">${enLien(esc(p.titre), lienTitre)}</p>${p.sous_titre ? `<p class="contexte__sous">${enLien(esc(p.sous_titre), lienChamp(p, 'sous_titre'))}</p>` : ''}`;
      if (page === 'hubcaps') {
        const n = numero(p.titre);
        return n ? `<p class="contexte__numero">${enLien(`NUMERO ${esc(n)}`, lienTitre)}</p>` : titre;
      }
      if (simple) {
        const lien = lienProjet ? lienProjet(p) : '';
        return `${titre}${lien ? `<a class="bouton contexte__plus" href="${esc(lien)}">More</a>` : ''}`;
      }
      if (projets.length < 2) return '';
      const prec = projets[(pi - 1 + projets.length) % projets.length];
      const suiv = projets[(pi + 1) % projets.length];
      return `
        <button type="button" class="contexte__projet" data-saut="-1"><span>‹ Previous project</span><small>${esc(prec.titre)}</small></button>
        <button type="button" class="contexte__projet" data-saut="1"><span>Next project ›</span><small>${esc(suiv.titre)}</small></button>`;
    };

    const plat = [];
    projets.forEach((p, pi) => p.images.forEach((src, k) => plat.push({ pi, k, src })));
    scene.classList.toggle('article__scene--seule', plat.length < 2);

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
        const html = details(pi);
        infos.innerHTML = html;
        if (contexte) contexte.innerHTML = html;
        if (!simple) {
          zoneTexte.innerHTML = `
            ${p.sous_titre ? `<p class="surtitre">${enLien(esc(p.sous_titre), lienChamp(p, 'sous_titre'))}</p>` : ''}
            <h2>${enLien(esc(p.titre), lienChamp(p, 'titre'))}</h2>
            ${p.texte ? `<div class="texte">${md(p.texte)}</div>` : ''}
            <p class="article__compteur"></p>
            ${autres(pi)}`;
          const fabrication = p.images.slice(p.nbFinales);
          zoneVignettes.innerHTML = `${listeVignettes(p.images.slice(0, p.nbFinales), 0)}${
            fabrication.length
              ? `<h3 class="article__section">In the workshop</h3>${listeVignettes(fabrication, p.nbFinales)}`
              : ''
          }`;
          zoneTexte.scrollTop = 0;
          zoneVignettes.scrollTop = 0;
          zoneVignettes.scrollLeft = 0;
        }
      }

      zoomer(false);
      image.src = media(src);
      image.alt = p.images.length > 1 ? `${p.titre} — photo ${k + 1}` : p.titre;
      if (!simple) {
        $('.article__compteur', el).textContent =
          p.images.length > 1 ? `${k + 1} / ${p.images.length}${k >= p.nbFinales ? ' · In the workshop' : ''}` : '';
        zoneVignettes.querySelectorAll('button').forEach((b) => {
          const actif = Number(b.dataset.k) === k;
          b.classList.toggle('actif', actif);
          if (actif) b.scrollIntoView({ block: 'nearest', inline: 'nearest' });
        });
      }

      const hash = `#${p.slug}${k ? `/${k + 1}` : ''}`;
      if (hash !== location.hash) history[historique === 'push' ? 'pushState' : 'replaceState'](null, '', hash);

      const suivante = plat[(pos + 1) % plat.length];
      if (suivante) new Image().src = media(suivante.src);
    };

    const debutProjet = (pi) => plat.findIndex((x) => x.pi === pi && x.k === 0);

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
      infos.innerHTML = '';
      if (contexte) contexte.innerHTML = '';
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

    // Jump to the start of another project (links "More" under the text, buttons "Previous / Next project").
    const allerAuProjet = (pi) => {
      montrer(debutProjet((pi + projets.length) % projets.length));
      el.scrollTop = 0;
      if (zoneTexte) zoneTexte.focus({ preventScroll: true });
    };
    const surDetails = (e) => {
      const b = e.target.closest('[data-saut]');
      if (b) allerAuProjet(projetAffiche + Number(b.dataset.saut));
    };
    infos.addEventListener('click', surDetails);
    if (contexte) contexte.addEventListener('click', surDetails);

    $('.article__fermer', el).addEventListener('click', () => fermer());
    $('.article__nav--prec', el).addEventListener('click', () => montrer(pos - 1));
    $('.article__nav--suiv', el).addEventListener('click', () => montrer(pos + 1));
    if (!simple) {
      zoneVignettes.addEventListener('click', (e) => {
        const b = e.target.closest('button');
        if (b) montrer(pos - plat[pos].k + Number(b.dataset.k));
      });
      zoneTexte.addEventListener('click', (e) => {
        const a = e.target.closest('a[data-pi]');
        if (!a) return;
        e.preventDefault();
        allerAuProjet(Number(a.dataset.pi));
      });
    }
    document.addEventListener('keydown', (e) => {
      if (el.hidden) return;
      if (e.key === 'Escape') fermer();
      if (e.key === 'ArrowLeft') montrer(pos - 1);
      if (e.key === 'ArrowRight') montrer(pos + 1);
    });

    // Mouse: click on the large photo (or on the magnifier) = zoom in, move to explore, click again = zoom out.
    const viser = (e) => {
      const b = scene.getBoundingClientRect();
      const x = ((e.clientX - b.left) / b.width) * 100;
      const y = ((e.clientY - b.top) / b.height) * 100;
      image.style.transformOrigin = `${Math.min(100, Math.max(0, x))}% ${Math.min(100, Math.max(0, y))}%`;
    };
    image.addEventListener('click', (e) => {
      if (tactile.matches) return;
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

    // Swipe left / right on touch screens (not while two fingers are zooming, nor on a zoomed-in page).
    let departX = null;
    scene.addEventListener('touchstart', (e) => {
      departX = e.touches.length === 1 ? e.touches[0].clientX : null;
    }, { passive: true });
    scene.addEventListener('touchend', (e) => {
      if (departX === null || zoome() || e.touches.length) return;
      if (window.visualViewport && window.visualViewport.scale > 1.05) return;
      const dx = e.changedTouches[0].clientX - departX;
      departX = null;
      if (Math.abs(dx) > 50) montrer(pos + (dx < 0 ? 1 : -1));
    });

    return { ouvrir, synchroniser };
  };

  /* ---------- Other pages ---------- */

  const afficherAbout = (a) => {
    const photos = (a.photos || []).filter(Boolean);
    // The photo beside the text on a computer, before the text on a phone.
    $('#contenu').innerHTML = `
      <section class="page page--about">
        ${
          photos.length
            ? `<div class="about__photos">${photos
                .map((p) => `<img src="${esc(media(p))}" alt=""${proportion(p) ? ` style="aspect-ratio:${proportion(p).toFixed(4)}"` : ''}>`)
                .join('')}</div>`
            : ''
        }
        <div class="about__texte">
          <h1>${enLien(esc(a.titre || 'About'), lienChamp(a, 'titre'))}</h1>
          <div class="texte">${md(a.texte)}</div>
        </div>
      </section>`;
  };

  // No contact form for now: the e-mail address and the networks only.
  const afficherContact = (c, r) => {
    $('#contenu').innerHTML = `
      <section class="page page--contact">
        <h1>${enLien(esc(c.titre || 'Contact'), lienChamp(c, 'titre'))}</h1>
        <div class="texte">${md(c.texte)}</div>
        ${r.email ? `<p class="contact__email">${enLien(esc(r.email), lienChamp(r, 'email', { actif: true, parDefaut: `mailto:${r.email}` }), '')}</p>` : ''}
        ${lignesLibres(c.lignes, 'contact__ligne')}
        ${liensReseaux({ reseaux: r.reseaux, portfolio_pdf: r.portfolio_pdf })}
      </section>`;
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

      if (GALERIES.includes(page)) afficherGalerie(donnees, page === 'portfolio' ? await chargerLiensProjets() : null);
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
