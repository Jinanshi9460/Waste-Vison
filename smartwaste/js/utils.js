function timeAgo(iso) {
  const normalized = iso.includes('T') ? iso : iso.replace(' ', 'T');
  const then = new Date(normalized.endsWith('Z') ? normalized : normalized + 'Z');
  const sec = Math.floor((Date.now() - then.getTime()) / 1000);
  if (sec < 60) return `${sec}s ago`;
  if (sec < 3600) return `${Math.floor(sec / 60)}m ago`;
  if (sec < 86400) return `${Math.floor(sec / 3600)}h ago`;
  return `${Math.floor(sec / 86400)}d ago`;
}

function escapeHtml(str) {
  const el = document.createElement('div');
  el.textContent = str;
  return el.innerHTML;
}

function refreshIcons(root) {
  const scope = root || document;
  scope.querySelectorAll('[data-icon]').forEach((el) => {
    const name = el.getAttribute('data-icon');
    if (window.ICONS && ICONS[name]) el.innerHTML = ICONS[name];
  });
}

function initShellIcons() {
  refreshIcons(document.getElementById('sidebar'));
}

window.timeAgo = timeAgo;
window.escapeHtml = escapeHtml;
window.refreshIcons = refreshIcons;
window.initShellIcons = initShellIcons;
