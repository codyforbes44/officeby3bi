import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/products/meet_/terms")({
  staticData: { sitemap: true },
  head: () => legalHead("/products/meet/terms", "Meets Terms of Service", "The terms for hosting and joining video meetings on 3ʙɪ Meets."),
  component: () => (
    <LegalPage title="3ʙɪ Meets Terms of Service" updated="October 18, 2026">
      <p>These terms cover 3ʙɪ Meets and add to the main <Link to="/terms">3ʙɪ Terms of Service</Link>. By hosting or joining a meeting you agree to them and to the <Link to="/products/meet/acceptable-use">Meets Acceptable Use Policy</Link>.</p>
      <h2>Hosts</h2>
      <ul>
        <li>You need a 3ʙɪ account to host. You are responsible for your meetings and everyone you admit.</li>
        <li>You must tell participants before recording, captioning or transcribing, and follow the recording-consent laws that apply to them.</li>
        <li>Keep your meeting links and personal room link safe; anyone with a link can ask to join.</li>
      </ul>
      <h2>Guests</h2>
      <p>Guests may join without an account. Use a name that identifies you honestly and follow the host's instructions. A host can mute or remove you.</p>
      <h2>Recordings and AI notes</h2>
      <p>Recordings are saved to the host's Drive. AI transcripts and summaries can contain mistakes; check them before relying on them.</p>
      <h2>Service</h2>
      <p>Meets is included with 3ʙɪ accounts at no extra charge today. Call quality depends on your device and connection. We may change or limit features to keep the service reliable, and we will give notice before introducing any fees.</p>
      <h2>Suspension</h2>
      <p>We may end a meeting or suspend an account that breaks these terms or the acceptable use policy.</p>
      <h2>Liability</h2>
      <p>Meets is provided "as is". To the extent the law allows, our liability is limited as described in the main terms.</p>
      <h2>Contact</h2>
      <p><a href={`mailto:${BRAND.supportEmail}?subject=Meets%20terms`}>{BRAND.supportEmail}</a></p>
    </LegalPage>
  ),
});
