"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef} from "react";
import styles from "./RegistrationBrowserNotice.module.css";

const noticeKey = "guoke.registration-browser-notice.v1";

function wasShown() {
  try {
    if (window.localStorage.getItem(noticeKey) === "1") return true;
  } catch { /* Some browsers restrict local storage. */ }
  return document.cookie.split(";").some(cookie => cookie.trim() === `${noticeKey}=1`);
}

function remember() {
  try {
    window.localStorage.setItem(noticeKey, "1");
  } catch {
    document.cookie = `${noticeKey}=1; Max-Age=31536000; Path=/; SameSite=Lax; Secure`;
  }
}

export function RegistrationBrowserNotice() {
  const pathname = usePathname();
  const inGames = pathname === "/games" || pathname.startsWith("/games/");
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (inGames || wasShown()) return;
    let cancelled = false;

    async function showForVisitor() {
      const response = await fetch("/api/auth/me", {cache: "no-store"});
      if (!response.ok) return;
      const session = await response.json();
      const element = dialog.current;
      if (cancelled || session?.user !== null || !element || wasShown()) return;

      if (typeof element.showModal === "function") {
        element.showModal();
      } else {
        // Keep the notice readable on browsers without native modal dialogs.
        element.setAttribute("open", "");
        dismiss.current?.focus();
      }
      remember();
    }

    void showForVisitor().catch(() => { /* Keep the site usable if the session check fails. */ });
    return () => { cancelled = true; };
  }, [inGames]);

  if (inGames) return null;

  function close() {
    const element = dialog.current;
    if (typeof element?.close === "function") element.close();
    else element?.removeAttribute("open");
  }

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby="registration-browser-notice-title"
      aria-describedby="registration-browser-notice-text"
      onKeyDown={event => { if (event.key === "Escape") close(); }}
    >
      <h2 id="registration-browser-notice-title">注册提示</h2>
      <p id="registration-browser-notice-text">注册失败可能是浏览器版本过低，请换个较新的浏览器重试。</p>
      <button ref={dismiss} type="button" onClick={close}>知道了</button>
    </dialog>
  );
}
