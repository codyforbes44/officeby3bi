import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/privacy")({
  staticData: { sitemap: true },
  head: () => legalHead("/privacy", "Privacy Policy", "How 3ʙɪ collects, uses and protects your data and email."),
  component: () => (
    <LegalPage title="Privacy Policy" updated="October 18, 2026">
      <p>{BRAND.name} provides Mail, Calendar, Drive, Meets and Maps for customers in the US and around the world. This policy explains what we collect when you use Ʒʙɪ and how we use it. Our parent website is <a href={BRAND.website}>3bi.io</a>.</p>
      <p>{BRAND.headquarters}.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Account details: your email address and, if you use Google sign-in, your name and profile picture.</li>
        <li>Domains, addresses and aliases you set up.</li>
        <li>Email you send and receive through the service, including attachments.</li>
        <li>If you connect Gmail: the messages you choose to view, accessed with the permissions you grant.</li>
      </ul>
      <h2>How we use it</h2>
      <ul>
        <li>To deliver, store and display your email.</li>
        <li>To run AI features (summaries, suggested replies) only when you request them.</li>
        <li>To secure the service and prevent abuse.</li>
      </ul>
      <p>We do not sell your data or use your email for advertising.</p>
      <h2>Service providers</h2>
      <p>We use trusted providers to operate the service: an email delivery provider to send and receive mail, a cloud host for storage and sign-in, and an AI provider for features you trigger. They process data only on our behalf.</p>
      <h2>Google user data</h2>
      <p>3ʙɪ Mail's use of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. Gmail data is only shown to you, is not used for advertising, and is not used to train AI models. You can disconnect Gmail at any time.</p>
      <h2>Retention and deletion</h2>
      <p>Your mail is kept until you delete it. To delete your account and all associated data, email <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.</p>
      <h2>Security</h2>
      <p>Your data is private to your account. Attachments are stored privately and email content is displayed in an isolated view.</p>
      <h2>Contact</h2>
      <p>Questions about privacy: <a href={`mailto:${BRAND.supportEmail}`}>{BRAND.supportEmail}</a>.</p>
    </LegalPage>
  ),
});
