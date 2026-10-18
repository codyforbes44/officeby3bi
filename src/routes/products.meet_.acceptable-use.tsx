import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/products/meet_/acceptable-use")({
  staticData: { sitemap: true },
  head: () => legalHead("/products/meet/acceptable-use", "Meets Acceptable Use Policy", "What is and isn't allowed in 3ʙɪ Meets video calls."),
  component: () => (
    <LegalPage title="3ʙɪ Meets Acceptable Use Policy" updated="October 18, 2026">
      <p>This policy applies to everyone in a 3ʙɪ Meets call and adds to the main <Link to="/acceptable-use">3ʙɪ Acceptable Use Policy</Link>.</p>
      <h2>Not allowed</h2>
      <ul>
        <li>Recording, screenshotting or transcribing others without the consent the law requires.</li>
        <li>Joining meetings you weren't invited to, guessing meeting codes, or disrupting calls ("zoombombing").</li>
        <li>Harassment, threats, hate speech, or sexual content involving minors.</li>
        <li>Sharing illegal content, malware, or files you have no right to share.</li>
        <li>Impersonating another person or business in your display name.</li>
        <li>Using Meets for spam, scams, or to collect people's personal data deceptively.</li>
        <li>Overloading the service, scraping, or getting around host controls, waiting rooms or locks.</li>
      </ul>
      <h2>Host responsibilities</h2>
      <p>Hosts should use the waiting room and lock features for sensitive calls and remove anyone who breaks this policy.</p>
      <h2>Enforcement</h2>
      <p>We may end meetings, remove content or suspend accounts that break this policy, and report illegal activity to authorities.</p>
      <h2>Report abuse</h2>
      <p>Email <a href={`mailto:${BRAND.supportEmail}?subject=Meets%20abuse%20report`}>{BRAND.supportEmail}</a> with the meeting link, time and what happened.</p>
    </LegalPage>
  ),
});
