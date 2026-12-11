/* AoE2 Speider – installerbar nettapp.
   Registrerer service workeren (virker uten nett og henter nye versjoner selv)
   og viser «Installer»-knappen der nettleseren støtter det. */
(function () {
  'use strict';
  var P = window.AOE_PWA = { installed: false, canInstall: false, updateReady: false, install: install };
  var deferred = null, loadedAt = Date.now();
  function tell() { try { document.dispatchEvent(new Event('aoe-pwa')); } catch (e) { /* gammel nettleser */ } }

  P.installed = (window.matchMedia && matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;

  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); deferred = e; P.canInstall = true; tell(); });
  window.addEventListener('appinstalled', function () { deferred = null; P.canInstall = false; P.installed = true; tell(); });

  function install() {
    if (!deferred) return;
    deferred.prompt();
    deferred.userChoice.then(function () { deferred = null; P.canInstall = false; tell(); });
  }

  /* Ny versjon: last på nytt med en gang hvis siden nettopp ble åpnet.
     Ellers vises en liten knapp, så siden aldri hopper midt i et game. */
  function banner() {
    if (document.getElementById('upd-banner')) return;
    var b = document.createElement('button');
    b.id = 'upd-banner'; b.type = 'button'; b.textContent = 'Ny versjon klar – trykk for å oppdatere';
    b.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:calc(92px + env(safe-area-inset-bottom));z-index:50;border:0;border-radius:99px;padding:10px 18px;background:#1d5cab;color:#fff;font:600 14px/1.2 system-ui,sans-serif;box-shadow:0 4px 16px rgba(0,0,0,.25);cursor:pointer';
    b.addEventListener('click', function () { location.reload(); });
    document.body.appendChild(b);
  }

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    var hadController = !!navigator.serviceWorker.controller, reloaded = false;
    navigator.serviceWorker.addEventListener('controllerchange', function () {
      if (!hadController || reloaded) { hadController = true; return; }
      P.updateReady = true; tell();
      if (Date.now() - loadedAt < 15000) { reloaded = true; location.reload(); } else banner();
    });
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').then(function (reg) {
        /* Se etter oppdatering når appen kommer i forgrunnen igjen. */
        document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') reg.update().catch(function () {}); });
      }).catch(function () { /* uten service worker virker siden fortsatt, bare ikke uten nett */ });
    });
  }
})();
