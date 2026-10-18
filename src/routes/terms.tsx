import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/terms")({
  staticData: { sitemap: true },
  head: () => legalHead("/terms", "Terms of Service", "The terms that apply when you use 3ʙɪ."),
  component: () => (
    <LegalPage title="Terms of Service" updated="October 18, 2026">
      <p>Office is part of <a href={BRAND.website}>{BRAND.name}</a>, a local AI resources provider based in {BRAND.location}, serving Bryan County and the Texoma region. By creating an account or using Office (Mail, Calendar, Drive, Meets or Maps), you agree to these terms.</p>
      <h2>Your account</h2>
      <p>You are responsible for keeping your sign-in secure and for all activity on your account.</p>
      <h2>Your domains</h2>
      <p>You may only add domains you own or are authorized to manage. You are responsible for your DNS settings; changing incoming-mail records can redirect all mail for a domain.</p>
      <h2>Acceptable use</h2>
      <p>You must follow our <Link to="/acceptable-use">Acceptable Use Policy</Link>. We may suspend accounts that send spam or abuse the service.</p>
      <h2>Your content</h2>
      <p>You own your email and files. You give us permission to store, process and transmit them only as needed to provide the service.</p>
      <h2>AI features</h2>
      <p>AI summaries and suggested replies can be wrong. Review them before relying on or sending them.</p>
      <h2>Availability</h2>
      <p>The service is provided "as is" without warranties. We aim for reliable delivery but cannot guarantee that every message is delivered or received.</p>
      <h2>Limitation of liability</h2>
      <p>To the extent permitted by law, we are not liable for indirect or consequential losses, including lost mail or data.</p>
      <h2>Changes and termination</h2>
      <p>We may update these terms and will note the date above. You may stop using the service at any time.</p>
      <h2>Contact</h2>
      <p><a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a></p>
    </LegalPage>
  ),
});
