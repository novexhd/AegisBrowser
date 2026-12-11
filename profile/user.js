/*
 * Aegis – Firefox-Einstellungen (user.js)
 * ------------------------------------------------------------
 * Diese Datei gilt nur für das Aegis-Profil. Firefox liest sie
 * bei jedem Start und setzt die Werte neu.
 *
 * Das normale Firefox-Profil wird nicht angefasst.
 */

/* ---------- Aegis ---------- */

// Eigene CSS-Dateien erlauben.
user_pref("toolkit.legacyUserProfileCustomizations.stylesheets", true);

/* fx-autoconfig: schwebende Seitenleiste.
   Der Hinweis beim ersten Start wird übersprungen, Updates werden nicht geprüft. */
user_pref("userChromeJS.firstRunShown", true);
user_pref("userChromeJS.updates.update-check.enabled", false);

// Eine signierte Erweiterung im eigenen Profil sofort aktivieren.
user_pref("extensions.autoDisableScopes", 0);

/* ---------- Erster Start ---------- */

// Keine Firefox-Begruessung und keine "Was ist neu"-Seite.
user_pref("browser.aboutwelcome.enabled", false);
user_pref("browser.startup.firstrunSkipsHomepage", false);
user_pref("browser.startup.homepage_override.mstone", "ignore");
user_pref("browser.messaging-system.whatsNewPanel.enabled", false);
user_pref("browser.shell.skipDefaultBrowserCheckOnFirstRun", true);
user_pref("browser.uitour.enabled", false);

// Firefox View nicht in der Tab-Leiste.
user_pref("browser.firefox-view.feature-enabled", false);
user_pref("browser.tabs.firefox-view", false);

// Ruhige Startseite, falls die Erweiterung einmal fehlt.
user_pref("browser.newtabpage.activity-stream.feeds.topsites", false);
user_pref("browser.newtabpage.activity-stream.default.sites", "");

/* ---------- Datenschutz ---------- */

// Telemetrie und Studien aus.
user_pref("toolkit.telemetry.enabled", false);
user_pref("toolkit.telemetry.unified", false);
user_pref("toolkit.telemetry.archive.enabled", false);
user_pref("datareporting.healthreport.uploadEnabled", false);
user_pref("datareporting.policy.dataSubmissionEnabled", false);
user_pref("app.shield.optoutstudies.enabled", false);
user_pref("browser.ping-centre.telemetry", false);

// Strenger Schutz gegen Verfolgung und Fingerprinting.
user_pref("privacy.trackingprotection.enabled", true);
user_pref("privacy.trackingprotection.socialtracking.enabled", true);
user_pref("privacy.trackingprotection.cryptomining.enabled", true);
user_pref("privacy.trackingprotection.fingerprinting.enabled", true);
user_pref("privacy.trackingprotection.emailtracking.enabled", true);
user_pref("network.cookie.cookieBehavior", 5);

// Keine Werbung und keine Empfehlungen auf Startseiten.
user_pref("browser.newtabpage.activity-stream.showSponsored", false);
user_pref("browser.newtabpage.activity-stream.showSponsoredTopSites", false);
user_pref("browser.newtabpage.activity-stream.feeds.section.topstories", false);
user_pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.addons", false);
user_pref("browser.newtabpage.activity-stream.asrouter.userprefs.cfr.features", false);
user_pref("browser.discovery.enabled", false);
user_pref("extensions.pocket.enabled", false);
user_pref("browser.urlbar.quicksuggest.sponsored", false);

// Den KI-Chat in der Seitenleiste nicht einblenden.
user_pref("browser.ml.chat.enabled", false);

/* ---------- DRM und Medien ---------- */

// Netflix, Spotify und andere DRM-Dienste.
user_pref("media.eme.enabled", true);
user_pref("media.gmp-widevinecdm.enabled", true);
user_pref("media.gmp-widevinecdm.visible", true);

/* ---------- Start, Tabs, Sitzung ---------- */

/* Feste Kennung fuer die Erweiterung.
   Firefox vergibt sonst bei jeder Installation eine neue Adresse.
   Mit dieser festen Kennung kennt Aegis seine eigene Startseite schon
   beim ersten Start. Die Kennung ist kein Geheimnis. */
user_pref(
  "extensions.webextensions.uuids",
  "{\"aegis@novexhd.local\":\"7f3d2f4e-9a51-4c8e-b3d6-a1c05e9d1f27\"}"
);

// Immer auf der Aegis-Startseite starten. Der neue Tab ist die Aegis-Seite.
user_pref("browser.startup.page", 1);
user_pref(
  "browser.startup.homepage",
  "moz-extension://7f3d2f4e-9a51-4c8e-b3d6-a1c05e9d1f27/newtab/newtab.html"
);
user_pref("browser.shell.checkDefaultBrowser", false);
user_pref("browser.tabs.warnOnClose", true);
user_pref("browser.tabs.loadDivertedInBackground", false);

// Kacheln und Layout kommen von Aegis, Firefox-Startseite bleibt still.
user_pref("browser.newtabpage.enabled", true);

/* ---------- Sync ---------- */

// Sync bleibt an. Ohne Mozilla-Konto funktioniert nichts, das ist Absicht.
user_pref("identity.fxaccounts.enabled", true);
user_pref("services.sync.engine.tabs", true);

/* ---------- Downloads ---------- */

// Keine automatisch geöffneten Dateien, keine Überraschungen.
user_pref("browser.download.alwaysOpenPanel", false);
user_pref("browser.download.manager.addToRecentDocs", true);
user_pref("browser.download.start_downloads_in_tmp_dir", false);

/* ---------- Oberfläche ---------- */

user_pref("browser.compactmode.show", true);
user_pref("browser.uidensity", 0);
user_pref("browser.tabs.drawInTitlebar", true);
user_pref("taskbar.grouping.useprofile", true);
user_pref("browser.toolbars.bookmarks.visibility", "never");
user_pref("ui.systemUsesDarkTheme", 1);
user_pref("browser.theme.content-theme", 0);
user_pref("browser.theme.toolbar-theme", 0);
user_pref("extensions.activeThemeID", "firefox-compact-dark@mozilla.org");

/* ---------- Updates ---------- */

/* Kein Selbst-Update des Aegis-Browserlaufs.
   Ein Update, das im Hintergrund laeuft und abgebrochen wird, laesst den
   Programmordner unvollstaendig zurueck. Aegis aktualisiert deshalb nur
   ueber Install.bat: das Skript sichert zuerst und tauscht dann den Lauf. */
user_pref("app.update.auto", false);
user_pref("app.update.enabled", false);
user_pref("app.update.background.enabled", false);
user_pref("app.update.service.enabled", false);
