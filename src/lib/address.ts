import { useSearchParams } from "next/navigation";
import { useSyncExternalStore } from "react";

const changed = "wdcr-address";

const subscribe = (listener: () => void) => {
  window.addEventListener("popstate", listener);
  window.addEventListener(changed, listener);
  return () => {
    window.removeEventListener("popstate", listener);
    window.removeEventListener(changed, listener);
  };
};

/**
 * The part of the address after "?". Read from the browser itself: the router's
 * copy can stay behind when someone clicks while Back is still loading.
 */
export function useAddress() {
  const first = useSearchParams().toString();
  const search = useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => (first ? `?${first}` : ""),
  );
  return new URLSearchParams(search);
}

export function setAddress(url: string, replace = false) {
  window.history[replace ? "replaceState" : "pushState"](null, "", url);
  window.dispatchEvent(new Event(changed));
}
