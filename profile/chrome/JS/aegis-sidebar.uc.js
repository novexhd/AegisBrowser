// ==UserScript==
// @id aegis-sidebar@novexhd
// @description Schwebende Seitenleiste mit Apps, wie in Opera
// @author novexhd
// @include main
// @loadOrder 20
// ==/UserScript==

/* Aegis – schwebende Seitenleiste.
   Die Apps öffnen sich IM Panel, nicht in einem Tab.
   Web-Erweiterungen dürfen fremde Seiten nicht einbetten. Deshalb läuft
   dieses Skript im Browser-Kontext (fx-autoconfig). */

(function () {
  if (window.__aegisSidebar) return;
  window.__aegisSidebar = true;

  /* Feste Kennung der Erweiterung, siehe profile/user.js. */
  const EXT = "moz-extension://7f3d2f4e-9a51-4c8e-b3d6-a1c05e9d1f27";

  const APPS = [
    { name: "ChatGPT", url: "https://chatgpt.com/", icon: EXT + "/assets/apps/chatgpt.png" },
    { name: "Claude", url: "https://claude.ai/", icon: EXT + "/assets/apps/anthropic.svg" },
    { name: "Gmail", url: "https://mail.google.com/", icon: EXT + "/assets/apps/gmail.svg" },
    { name: "WhatsApp", url: "https://web.whatsapp.com/", icon: EXT + "/assets/apps/whatsapp.svg" },
    { name: "Spotify", url: "https://open.spotify.com/", icon: EXT + "/assets/apps/spotify.svg" },
    { name: "TikTok", url: "https://www.tiktok.com/", icon: EXT + "/assets/apps/tiktok.svg" },
    { name: "Instagram", url: "https://www.instagram.com/", icon: EXT + "/assets/apps/instagram.svg" },
    { name: "CasaOS", url: "http://casaos.local/", icon: EXT + "/assets/apps/casaos.png" }
  ];

  const CSS = `
    #aegis-panel {
      position: absolute;
      left: 8px;
      top: 8px;
      bottom: 8px;
      width: 470px;
      max-width: 70vw;
      z-index: 500;
      display: flex;
      border-radius: 18px;
      overflow: hidden;
      border: 1px solid rgba(255, 255, 255, 0.18);
      background: rgba(18, 20, 38, 0.94);
      box-shadow: 0 30px 80px rgba(0, 0, 0, 0.60);
    }
    #aegis-panel[hidden] { display: none !important; }
    #aegis-rail {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
      width: 52px;
      flex: none;
      padding: 8px 0;
      background: rgba(255, 255, 255, 0.06);
      border-right: 1px solid rgba(255, 255, 255, 0.10);
    }
    #aegis-rail .aegis-app {
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 11px;
      background: rgba(255, 255, 255, 0.07);
      border: 1px solid rgba(255, 255, 255, 0.10);
      cursor: pointer;
      list-style-image: none;
      padding: 0;
    }
    #aegis-rail .aegis-app:hover {
      background: rgba(255, 255, 255, 0.18);
      border-color: rgba(255, 255, 255, 0.28);
    }
    #aegis-rail .aegis-app[selected="true"] {
      background: rgba(142, 201, 255, 0.24);
      border-color: rgba(142, 201, 255, 0.65);
    }
    #aegis-rail .aegis-app image {
      width: 22px;
      height: 22px;
    }
    #aegis-rail .aegis-close {
      margin-top: auto;
      color: #eef2fb;
      font-size: 14px;
    }
    #aegis-frame {
      flex: 1;
      min-width: 0;
      background: #0b0d18;
    }
    #aegis-toggle image { width: 16px; height: 16px; }
  `;

  function build(doc) {
    const style = doc.createElementNS("http://www.w3.org/1999/xhtml", "style");
    style.textContent = CSS;
    doc.documentElement.appendChild(style);

    const panel = doc.createXULElement("box");
    panel.id = "aegis-panel";
    panel.hidden = true;

    const rail = doc.createXULElement("box");
    rail.id = "aegis-rail";

    const frame = doc.createXULElement("browser");
    frame.id = "aegis-frame";
    frame.setAttribute("type", "content");
    frame.setAttribute("remote", "true");
    frame.setAttribute("maychangeremoteness", "true");
    frame.setAttribute("src", "about:blank");

    function select(app, button) {
      rail.querySelectorAll(".aegis-app").forEach((b) => b.setAttribute("selected", "false"));
      button.setAttribute("selected", "true");
      if (frame.currentURI && frame.currentURI.spec === app.url) return;
      frame.setAttribute("src", app.url);
    }

    APPS.forEach((app) => {
      const button = doc.createXULElement("toolbarbutton");
      button.className = "aegis-app";
      button.setAttribute("tooltiptext", app.name);
      const image = doc.createXULElement("image");
      image.setAttribute("src", app.icon);
      image.setAttribute("style", "width:22px;height:22px;");
      button.appendChild(image);
      button.addEventListener("command", () => select(app, button));
      button.addEventListener("click", () => select(app, button));
      rail.appendChild(button);
    });

    const close = doc.createXULElement("toolbarbutton");
    close.className = "aegis-app aegis-close";
    close.setAttribute("label", "×");
    close.setAttribute("tooltiptext", "Seitenleiste schließen");
    close.addEventListener("click", () => { panel.hidden = true; });
    rail.appendChild(close);

    panel.appendChild(rail);
    panel.appendChild(frame);

    const host = doc.getElementById("browser") || doc.getElementById("tabbrowser-tabbox");
    host.appendChild(panel);
    return panel;
  }

  function addButton(doc, panel) {
    const bar = doc.getElementById("nav-bar");
    if (!bar) return;
    const button = doc.createXULElement("toolbarbutton");
    button.id = "aegis-toggle";
    button.className = "toolbarbutton-1 chromeclass-toolbar-additional";
    button.setAttribute("tooltiptext", "Aegis-Seitenleiste");
    button.setAttribute("label", "Aegis");
    const image = doc.createXULElement("image");
    image.setAttribute("src", EXT + "/icons/aegis-32.png");
    button.appendChild(image);
    button.addEventListener("click", () => {
      panel.hidden = !panel.hidden;
    });
    bar.appendChild(button);
  }

  function start(doc) {
    if (doc.getElementById("aegis-panel")) return;
    const panel = build(doc);
    addButton(doc, panel);
  }

  if (document.readyState === "complete") {
    start(document);
  } else {
    window.addEventListener("load", () => start(document), { once: true });
  }
})();
