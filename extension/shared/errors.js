/* Aegis – zeigt den ersten Ladefehler im Tab-Titel, damit die Startseite nicht
   stumm leer bleibt. Im Normalbetrieb passiert hier nichts. */

let firstError = "";

function showError(message) {
  if (firstError) return;
  firstError = message;
  document.title = "Aegis Fehler: " + message;
}

window.addEventListener("error", (e) => {
  const file = (e.filename || "").split("/").pop();
  showError(e.message + " @ " + file + ":" + e.lineno);
});

window.addEventListener("unhandledrejection", (e) => {
  const r = e.reason;
  showError(r && r.message ? r.message : String(r));
});

document.addEventListener("securitypolicyviolation", (e) => {
  showError("CSP " + e.violatedDirective + " " + e.blockedURI);
});
