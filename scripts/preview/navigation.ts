// Preview shim for next/navigation.
import { useRoute } from "./router";

export function usePathname(): string {
  const { page } = useRoute();
  return page === "home" ? "/" : `/${page}`;
}

export function useSearchParams(): URLSearchParams {
  const { intent } = useRoute();
  return new URLSearchParams(intent ? { intent } : {});
}
