import { createFileRoute } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/acceptable-use")({
  staticData: { sitemap: true },
  head: () => legalHead("/acceptable-use", "Acceptable Use Policy", "What you can and can't do with 3ʙɪ."),
  component: () => (
    <LegalPage title="Acceptable Use Policy" updated="October 18, 2026">
      <p>To keep delivery reliable for everyone, you may not use 3ʙɪ to:</p>
      <ul>
        <li>Send unsolicited bulk email (spam) or mail to purchased lists.</li>
        <li>Send phishing, malware, or deceptive content, or impersonate others.</li>
        <li>Send from domains you don't own or aren't authorized to use.</li>
        <li>Harass, threaten, or send illegal content.</li>
        <li>Break anti-spam laws such as CAN-SPAM, CASL or GDPR.</li>
        <li>Attempt to bypass sending limits or interfere with the service.</li>
      </ul>
      <h2>Enforcement</h2>
      <p>We may pause sending or suspend accounts that violate this policy, with or without notice.</p>
      <h2>Report abuse</h2>
      <p>Email <a href={`mailto:${BRAND.supportEmail}?subject=Abuse%20report`}>{BRAND.supportEmail}</a> with the message headers.</p>
    </LegalPage>
  ),
});
