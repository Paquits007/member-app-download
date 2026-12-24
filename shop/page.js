// The QR's link carries a one-time pairing code after "#", which a browser never sends to a web server; this page
// sends it nowhere either. It only puts it into links that open the app on this phone, and copies that link when the
// app is downloaded, so that the app can pair when it first opens.
'use strict';

const TEST_APK = 'https://github.com/Paquits007/member-app-download/releases/download/test-1/member-test.apk';
const SHOP_APK = 'https://github.com/Paquits007/member-app-download/releases/download/shop/vip-gaming.apk';
const PACKAGE = 'com.pctimer.member';

/** The pairing code after "#", or null when there is none or it is not shaped like one. */
function codeIn(hash) {
  const found = /^#c=([A-Za-z0-9_-]{22})(&missing)?$/.exec(hash);
  return found ? { code: found[1], missing: Boolean(found[2]) } : null;
}

/** The code of a locked PC's screen after "#u=", or null. */
function unlockIn(hash) {
  const found = /^#u=([A-Za-z0-9_-]{22})$/.exec(hash);
  return found ? found[1] : null;
}

/** The links for a code. `page` is this page's address without anything after "#". */
function linksFor(code, page) {
  const app = `pcrental://pair?c=${code}`;
  // Chrome's own form: it opens only this app, and comes back here (not to a store) when the app is not installed
  const back = encodeURIComponent(`${page}#c=${code}&missing`);
  return { app, intent: `intent://pair?c=${code}#Intent;scheme=pcrental;package=${PACKAGE};S.browser_fallback_url=${back};end` };
}

/** The same three files are published twice: in the folder "shop" for the shop's copy, and beside it for the test copy. */
const isShop = (pathname) => /\/shop\/(index\.html)?$/.test(pathname);

function show(doc, where, userAgent, clipboard) {
  const el = (id) => doc.getElementById(id);
  const shop = isShop(where.pathname);
  el('testcopy').hidden = shop;
  if (!/Android/i.test(userAgent)) {
    el('notandroid').hidden = false;
    return;
  }
  el('download').href = shop ? SHOP_APK : TEST_APK;
  const unlock = unlockIn(where.hash);
  if (unlock) {
    el('unlock').hidden = false;
    el('unlockopen').href = `intent://unlock?c=${unlock}#Intent;scheme=pcrental;package=${PACKAGE};end`;
    return;
  }
  el('get').hidden = false;
  const found = codeIn(where.hash);
  el('nocode').hidden = Boolean(found);
  el('pair').hidden = !found;
  el('missing').hidden = !(found && found.missing);
  if (!found) return;
  const links = linksFor(found.code, `${where.origin}${where.pathname}`);
  el('open').href = links.intent;
  el('plain').href = links.app;
  // copied only on the member's own tap; the download carries on whether or not copying works
  el('download').onclick = () => { try { clipboard.writeText(links.app).catch(() => {}); } catch { /* "Open and pair" still works */ } };
}

if (typeof document !== 'undefined') {
  show(document, location, navigator.userAgent, navigator.clipboard);
  window.addEventListener('hashchange', () => location.reload());
}
