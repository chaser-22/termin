"use client";

import { useEffect } from "react";
import type { Locale } from "@/i18n/dict";
import { LOCALE_INFO } from "@/i18n/locales";


/**
 * Keeps <html lang> (and optionally the tab title) in the visitor's language.
 * The root layout stays static, so this happens once the page is running.
 */
export function HtmlLang({ locale, title }: { locale: Locale; title?: string }) {
  useEffect(() => {
    document.documentElement.lang = LOCALE_INFO[locale].tag;
    if (title) document.title = title;
  }, [locale, title]);
  return null;
}
