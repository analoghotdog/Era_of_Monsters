'use strict';

// Global runtime error surface (active before boot)
const errorOverlayEl = document.getElementById('error-overlay');
const errorTextEl = document.getElementById('error-text');

function showRuntimeError(err, contextLabel) {
  // Keep the first error: later ones are usually knock-on effects
  if (errorOverlayEl.style.display === 'block') return;
  const msg = (err && err.message) ? err.message : String(err);
  const stack = (err && err.stack) ? err.stack : '';
  const header = contextLabel ? '[' + contextLabel + '] ' : '';
  errorTextEl.textContent = header + msg + (stack ? '\n\n' + stack : '');
  errorOverlayEl.style.display = 'block';
}

window.addEventListener('error', function (ev) {
  showRuntimeError(ev.error || (ev.message + ' @ ' + ev.filename + ':' + ev.lineno + ':' + ev.colno), 'window.onerror');
});
window.addEventListener('unhandledrejection', function (ev) {
  showRuntimeError(ev.reason || 'Unhandled promise rejection', 'unhandledrejection');
});
