"use client";

import {usePathname} from "next/navigation";
import {useEffect, useRef} from "react";
import {remember, wasShown} from "@/lib/registration-notice";
import styles from "./RegistrationBrowserNotice.module.css";

export function RegistrationBrowserNotice() {
  const pathname = usePathname();
  const inGames = pathname === "/games" || pathname.startsWith("/games/");
  const dialog = useRef<HTMLDialogElement>(null);
  const dismiss = useRef<HTMLButtonElement>(null);
  const shownOnPage = useRef(false);

  useEffect(() => {
    if (inGames || shownOnPage.current || wasShown()) return;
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
      shownOnPage.current = true;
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
