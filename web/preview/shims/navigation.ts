import { useSyncExternalStore } from "react";

const read = () => "/" + (location.hash.replace(/^#\/?/, "") || "ringkasan");
const sub = (cb: () => void) => {
  window.addEventListener("hashchange", cb);
  return () => window.removeEventListener("hashchange", cb);
};

export function usePathname() {
  return useSyncExternalStore(sub, read, () => "/ringkasan");
}
export function redirect(to: string) {
  location.hash = to.replace(/^\//, "");
}

export function useRouter() {
  const go = (to: string) => {
    location.hash = to.replace(/^\//, "");
  };
  return { push: go, replace: go, back: () => history.back(), refresh: () => {}, prefetch: () => {} };
}
