/*
  Transition de page façon Persona.
  Ce fichier est autonome : il crée lui-même l'effet et son style.
  Chaque page n'a besoin que de cette ligne dans son <head> :
    <script src="transition.js"></script>
*/
(function () {
  'use strict';

  // Mets false si tu veux l'effet même quand Windows a les animations désactivées
  var RESPECTER_ANIMATIONS_REDUITES = true;

  var COULEURS = ['#4fd1ff', '#f4f8ff', '#1a56ff', '#02081c']; // cyan, blanc, bleu, bleu nuit
  var DUREE = 420;      // durée d'une bande (ms)
  var DECALAGE = 70;    // retard entre deux bandes (ms)
  var ATTENTE = 720;    // délai avant de changer de page (ms)
  var CLE = 'transition-arrivee';

  var racine = document.documentElement;
  if (RESPECTER_ANIMATIONS_REDUITES && window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  // La page précédente a lancé la transition : on cache la page jusqu'à ce que le rideau se lève
  var arrivee = false;
  try {
    arrivee = sessionStorage.getItem(CLE) === '1';
    sessionStorage.removeItem(CLE);
  } catch (e) {}

  // Style de l'effet, injecté ici pour ne dépendre d'aucun autre fichier
  var style = document.createElement('style');
  style.textContent =
    '.pt{position:fixed;inset:0;z-index:2147483647;overflow:hidden;pointer-events:none;visibility:hidden}' +
    '.pt.pt-on{visibility:visible}' +
    '.pt-bar{position:absolute;top:-10%;bottom:-10%;left:-60%;width:220%;transform:translateX(-130%) skewX(-20deg)}' +
    '.pt-label{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:0 16px;opacity:0;' +
      'color:#f4f8ff;font-family:"Bebas Neue",Impact,sans-serif;font-size:clamp(48px,13vw,160px);line-height:1;' +
      'text-transform:uppercase;text-shadow:6px 6px 0 #1a56ff}' +
    '.pt-in .pt-bar{animation:pt-in ' + DUREE + 'ms cubic-bezier(.7,0,.25,1) both}' +
    '.pt-out .pt-bar{animation:pt-out ' + DUREE + 'ms cubic-bezier(.7,0,.25,1) both}' +
    '.pt-in .pt-label{animation:pt-label-in 300ms 330ms both}' +
    '.pt-out .pt-label{animation:pt-label-out 250ms both}' +
    '@keyframes pt-in{from{transform:translateX(-130%) skewX(-20deg)}to{transform:translateX(0) skewX(-20deg)}}' +
    '@keyframes pt-out{from{transform:translateX(0) skewX(-20deg)}to{transform:translateX(130%) skewX(-20deg)}}' +
    '@keyframes pt-label-in{from{opacity:0;transform:translateX(-40px)}to{opacity:1;transform:none}}' +
    '@keyframes pt-label-out{from{opacity:1}to{opacity:0}}' +
    // couvre la page dès le premier affichage quand on arrive d'une transition
    'html.pt-arrive::before{content:"";position:fixed;inset:0;z-index:2147483646;background:#02081c}';
  document.head.appendChild(style);
  if (arrivee) racine.classList.add('pt-arrive');

  var rideau, bandes = [], titre;

  function construire() {
    rideau = document.createElement('div');
    rideau.className = 'pt';
    rideau.setAttribute('aria-hidden', 'true');
    COULEURS.forEach(function (couleur) {
      var b = document.createElement('span');
      b.className = 'pt-bar';
      b.style.background = couleur;
      rideau.appendChild(b);
      bandes.push(b);
    });
    titre = document.createElement('span');
    titre.className = 'pt-label';
    rideau.appendChild(titre);
    document.body.appendChild(rideau);
  }

  // sens = 'in' : le rideau se ferme / 'out' : le rideau se lève
  function jouer(sens, texte) {
    titre.textContent = texte || '';
    bandes.forEach(function (b, i) {
      var rang = sens === 'in' ? i : bandes.length - 1 - i;
      b.style.animationDelay = (rang * DECALAGE) + 'ms';
    });
    rideau.className = 'pt pt-on pt-' + sens;
  }

  function nomDeLaPage() {
    return document.body.getAttribute('data-title') || document.title.split('|')[0].trim();
  }

  document.addEventListener('DOMContentLoaded', function () {
    construire();

    if (arrivee) {
      jouer('out', nomDeLaPage());
      racine.classList.remove('pt-arrive');
      setTimeout(function () { rideau.className = 'pt'; }, DUREE + DECALAGE * bandes.length + 150);
    }

    document.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.target === '_blank' || a.hasAttribute('download')) return;
      var url = new URL(a.href, location.href);
      // seulement les liens vers une autre page du même site
      if (url.protocol !== location.protocol || url.host !== location.host || url.pathname === location.pathname) return;
      e.preventDefault();
      if (rideau.classList.contains('pt-in')) return;
      try { sessionStorage.setItem(CLE, '1'); } catch (err) {}
      jouer('in', a.getAttribute('data-title') || a.textContent.trim());
      setTimeout(function () { location.href = a.href; }, ATTENTE);
    });

    // retour arrière du navigateur : on enlève le rideau
    window.addEventListener('pageshow', function (ev) {
      if (ev.persisted) { rideau.className = 'pt'; racine.classList.remove('pt-arrive'); }
    });
  });
})();