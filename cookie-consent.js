/* ── cookie-consent.js ──────────────────────────────────────────
   CMP gratuito, open source e self-hosted (vanilla-cookieconsent v3).
   Sostituisce iubenda. Pilota il Google Consent Mode v2: Google
   Analytics 4 viene caricato (e i suoi cookie scritti) SOLO dopo il
   consenso alla categoria "analytics".

   I dati tecnici/funzionali del sito (la poesia in composizione, le
   preferenze, l'anti-spam) vivono in localStorage sul dispositivo
   dell'utente: sono strettamente necessari e non richiedono consenso.
   ──────────────────────────────────────────────────────────────── */
(function () {
  if (!window.CookieConsent) return;

  // Allinea il Consent Mode di Google allo stato del consenso.
  function syncGoogleConsent() {
    if (typeof gtag !== 'function') return;
    var ok = CookieConsent.acceptedCategory('analytics');
    gtag('consent', 'update', { analytics_storage: ok ? 'granted' : 'denied' });
  }

  CookieConsent.run({
    guiOptions: {
      consentModal:     { layout: 'box', position: 'bottom left', equalWeightButtons: true, flipButtons: false },
      preferencesModal: { layout: 'box', position: 'right',       equalWeightButtons: true, flipButtons: false }
    },

    // GA4 si attiva/disattiva al primo consenso e a ogni modifica.
    onFirstConsent: syncGoogleConsent,
    onConsent:      syncGoogleConsent,
    onChange:       syncGoogleConsent,

    categories: {
      necessary: { enabled: true, readOnly: true },
      analytics: {
        autoClear: {
          cookies: [
            { name: /^_ga/ },
            { name: '_gid' }
          ]
        }
      }
    },

    language: {
      default: 'it',
      translations: {
        it: {
          consentModal: {
            title: 'Cookie · un gesto gentile 🪨',
            description: 'tr#acque usa solo cookie tecnici necessari e, se acconsenti, Google Analytics per capire come viene vissuta l’esperienza — in forma aggregata e anonima. Nessuna pubblicità, nessuna profilazione.',
            acceptAllBtn: 'Accetta tutto',
            acceptNecessaryBtn: 'Rifiuta',
            showPreferencesBtn: 'Personalizza',
            footer: '<a href="privacy.html">Privacy Policy</a> · <a href="cookie-policy.html">Cookie Policy</a>'
          },
          preferencesModal: {
            title: 'Preferenze cookie',
            acceptAllBtn: 'Accetta tutto',
            acceptNecessaryBtn: 'Rifiuta tutto',
            savePreferencesBtn: 'Salva le preferenze',
            closeIconLabel: 'Chiudi',
            serviceCounterLabel: 'Servizi',
            sections: [
              {
                title: 'Come usiamo i cookie',
                description: 'tr#acque è un progetto d’arte digitale. Usiamo il minimo indispensabile: cookie tecnici per far funzionare la composizione della poesia e, solo con il tuo consenso, statistiche anonime di utilizzo.'
              },
              {
                title: 'Strettamente necessari',
                description: 'Permettono il funzionamento di base: ricordano la poesia che stai componendo, le tue preferenze e i limiti anti-spam. Restano sul tuo dispositivo e non vengono condivisi con noi. Non possono essere disattivati.',
                linkedCategory: 'necessary'
              },
              {
                title: 'Analitici — Google Analytics 4',
                description: 'Ci aiutano a capire, in forma aggregata e anonima, come viene usato il sito (pagine viste, tipo di dispositivo). Vengono attivati solo se acconsenti.',
                linkedCategory: 'analytics',
                cookieTable: {
                  headers: { name: 'Cookie', domain: 'Fornitore', desc: 'Descrizione', exp: 'Durata' },
                  body: [
                    { name: '_ga',   domain: 'Google', desc: 'Distingue gli utenti in forma anonima.', exp: '2 anni' },
                    { name: '_ga_*', domain: 'Google', desc: 'Mantiene lo stato della sessione.',       exp: '2 anni' }
                  ]
                }
              },
              {
                title: 'Maggiori informazioni',
                description: 'Per i dettagli leggi la <a href="privacy.html">Privacy Policy</a> e la <a href="cookie-policy.html">Cookie Policy</a>.'
              }
            ]
          }
        }
      }
    }
  });

  // Scorciatoia per riaprire il pannello dai link "Preferenze cookie".
  window.apriPreferenzeCookie = function (e) {
    if (e && e.preventDefault) e.preventDefault();
    CookieConsent.showPreferences();
  };
})();
