import { useCallback, useEffect, useState } from "react";

const read = (pages, fallback) => {
  const page = window.location.hash.replace(/^#\/?/, "");
  return pages.includes(page) ? page : fallback;
};

/** Keeps the page in the URL hash: reload stays put and the phone's Back button changes page
 * instead of closing the installed app. Hash routes need no server rewrite on GitHub Pages. */
export default function useHashPage(pages, fallback) {
  const [page, setPageState] = useState(() => read(pages, fallback));
  useEffect(() => {
    const sync = () => setPageState(read(pages, fallback));
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [pages, fallback]);
  const setPage = useCallback((next) => {
    setPageState(next);
    if (read(pages, fallback) !== next) window.history.pushState(null, "", `#/${next}`);
  }, [pages, fallback]);
  return [page, setPage];
}
