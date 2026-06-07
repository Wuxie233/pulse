"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { usePrefersReducedMotion } from "@/lib/motion/usePrefersReducedMotion";

const appRoutePattern = /^(?:\/$|\/scan(?:\/|$)|\/pre-trade(?:\/|$)|\/share(?:\/|$)|\/verify(?:\/|$))/;

function isPlainPrimaryClick(event: MouseEvent) {
  return event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
}

function internalAppHref(anchor: HTMLAnchorElement) {
  if (anchor.target && anchor.target !== "_self") return null;
  if (anchor.hasAttribute("download")) return null;

  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return null;
  if (!appRoutePattern.test(url.pathname)) return null;
  if (url.pathname === window.location.pathname && url.search === window.location.search) return null;

  return `${url.pathname}${url.search}${url.hash}`;
}

export function ViewTransitionRouter() {
  const router = useRouter();
  const prefersReducedMotion = usePrefersReducedMotion();

  useEffect(() => {
    const navigate = (href: string) => {
      if (prefersReducedMotion || !("startViewTransition" in document)) {
        router.push(href);
        return;
      }

      document.startViewTransition(() => {
        router.push(href);
      });
    };

    const handleClick = (event: MouseEvent) => {
      if (event.defaultPrevented || !isPlainPrimaryClick(event)) return;
      const target = event.target;
      if (!(target instanceof Element)) return;

      const anchor = target.closest<HTMLAnchorElement>("a[href]");
      if (!anchor) return;

      const href = internalAppHref(anchor);
      if (!href) return;

      event.preventDefault();
      navigate(href);
    };

    document.addEventListener("click", handleClick);

    return () => document.removeEventListener("click", handleClick);
  }, [prefersReducedMotion, router]);

  return null;
}
