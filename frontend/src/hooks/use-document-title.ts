import { useEffect } from "react";

const APP_TITLE_SUFFIX = "Studio Una";

export function useDocumentTitle(pageTitle: string): void {
  useEffect(() => {
    document.title = pageTitle
      ? `${pageTitle} — ${APP_TITLE_SUFFIX}`
      : `${APP_TITLE_SUFFIX} — Beleza que aproxima`;
  }, [pageTitle]);
}
