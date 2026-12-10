/**
 * widgets/JoinQr.tsx — the plan's public pages as BOUND QR codes and links.
 *
 * @since 2026-11-26 (a QR view asked for its page by an entity the page has no link to and
 *        read „noch nicht veröffentlicht“ over a published page)
 *
 * GENERATED FROM THE PLAN — one component and one hook per public page, already tied to
 * its page. Place it; never name an entity or a slug, never call PublicPageQr or
 * usePublicPageLink yourself for a page listed here:
 *   <MeldungAbgebenQr size="34vh" />   → #/public/meldung-abgeben (one link for everybody)
 *   <MeldekarteQr size="34vh" />   → #/public/meldekarte (one link for everybody)
 * Every component takes the QR's own props (size, showLink, linkClassName …).
 */
import { PublicPageQr, usePublicPageLink, type PublicPageQrProps } from '@/components/widgets/PublicPageQr';

type QrProps = Omit<PublicPageQrProps, 'entity' | 'recordId' | 'page'>;
type ForRecord = QrProps & { recordId: string | null | undefined };

/** „meldung-abgeben“ — one link for everybody — Bürger melden Lärm oder Geruch aus dem Industriegebiet in drei Schritten: Was (Art, Zeitpunkt, Stärke 1 bis 5 als Optionsfelder nebeneinander, bei Lärm die Lärm */
export function MeldungAbgebenQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="meldung-abgeben" {...qr} />;
}
export function useMeldungAbgebenLink() {
  return usePublicPageLink('', null, 'meldung-abgeben');
}

/** „meldekarte“ — one link for everybody — Öffentliche Karte aller Meldungen der letzten 30 Tage mit Art, Zeitpunkt und Stärke, ohne Namen und E-Mail-Adressen. */
export function MeldekarteQr(qr: QrProps) {
  return <PublicPageQr entity="" recordId={null} page="meldekarte" {...qr} />;
}
export function useMeldekarteLink() {
  return usePublicPageLink('', null, 'meldekarte');
}
