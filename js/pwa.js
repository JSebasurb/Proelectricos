/* Proeléctricos Popayán · app instalable: registra el service worker y ofrece "Instalar app" en el menú. */
(function () {
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  var ev = null;
  var ico = "<svg viewBox='0 0 24 24' aria-hidden='true'><path d='M12 4v10M8 10.5l4 4 4-4M5 19h14'/></svg>";
  function hide() { var b = document.getElementById('installBtn'); if (b) b.remove(); }
  function show() {
    if (document.getElementById('installBtn')) return;
    var f = document.querySelector('.drawer-foot'); if (!f) return;
    var b = document.createElement('button'); b.type = 'button'; b.id = 'installBtn'; b.className = 'drawer-acct';
    b.innerHTML = '<span class="di">' + ico + '</span><span>' + (typeof lang !== 'undefined' && lang === 'en' ? 'Install app' : 'Instalar app') + '</span>';
    b.addEventListener('click', function () {
      if (!ev) return; ev.prompt();
      ev.userChoice.then(function () { ev = null; hide(); });
    });
    f.insertBefore(b, f.children[1] || null);
  }
  window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); ev = e; show(); });
  window.addEventListener('appinstalled', function () { ev = null; hide(); });
})();
