"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

const seen = new Set<string>();
const tries = new Map<string, number>();
const queue: string[] = [];
let pumping = false;
let routerRef: ReturnType<typeof useRouter> | null = null;

function pump() {
  if (pumping) return;
  const href = queue.shift();
  if (!href || !routerRef) return;
  if (seen.has(href)) {
    pump();
    return;
  }
  pumping = true;
  seen.add(href);
  routerRef.prefetch(href, {
    kind: "full" as never,
    onInvalidate: () => {
      seen.delete(href);
      const count = (tries.get(href) ?? 0) + 1;
      tries.set(href, count);
      if (count > 3) return;
      window.setTimeout(() => warmHref(href), 800);
    },
  });
  window.setTimeout(() => {
    pumping = false;
    pump();
  }, 220);
}

export function warmHref(href: string, soon = false) {
  if (!href || !routerRef || seen.has(href)) return;
  if (soon) tries.set(href, 0);
  const at = queue.indexOf(href);
  if (at >= 0) {
    if (soon && at > 0) {
      queue.splice(at, 1);
      queue.unshift(href);
    }
    return;
  }
  if (soon) queue.unshift(href);
  else queue.push(href);
  pump();
}

export function WarmHrefs({ hrefs }: { hrefs: string[] }) {
  const router = useRouter();
  const key = hrefs.join("|");
  useEffect(() => {
    routerRef = router;
    for (const href of key.split("|")) warmHref(href);
  }, [router, key]);
  return null;
}
