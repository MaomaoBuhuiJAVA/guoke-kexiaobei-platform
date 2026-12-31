const noticeKey = "guoke.registration-browser-notice.v1";

export function wasShown() {
  try {
    if (window.localStorage.getItem(noticeKey) === "1") return true;
  } catch { /* Some browsers restrict local storage. */ }
  try {
    return document.cookie.split(";").some(cookie => cookie.trim() === `${noticeKey}=1`);
  } catch {
    return false;
  }
}

export function remember() {
  try {
    window.localStorage.setItem(noticeKey, "1");
    return;
  } catch { /* Try the cookie fallback independently. */ }
  try {
    document.cookie = `${noticeKey}=1; Max-Age=31536000; Path=/; SameSite=Lax; Secure`;
  } catch { /* Only the current page can remember the notice. */ }
}
