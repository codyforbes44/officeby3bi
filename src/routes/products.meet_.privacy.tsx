import { createFileRoute, Link } from "@tanstack/react-router";
import { LegalPage, legalHead } from "@/components/landing/LegalPage";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/products/meet_/privacy")({
  staticData: { sitemap: true },
  head: () => legalHead("/products/meet/privacy", "Meets Privacy Policy", "How 3ʙɪ Meets handles video, audio, recordings, captions and AI meeting notes."),
  component: () => (
    <LegalPage title="3ʙɪ Meets Privacy Policy" updated="October 18, 2026">
      <p>This policy covers 3ʙɪ Meets at meet.3bi.io and adds to the main <Link to="/privacy">3ʙɪ Privacy Policy</Link>. It applies to hosts with a 3ʙɪ account and to guests who join by link.</p>
      <h2>What we collect</h2>
      <ul>
        <li>Meeting details: title, time, meeting code, host, and who joined and left.</li>
        <li>Guest display names you type in the lobby. Guests do not need an account.</li>
        <li>Chat messages and files shared during a call. Files are stored in the host's 3ʙɪ Drive.</li>
        <li>Recordings, only when the host starts recording. Everyone sees a recording badge.</li>
        <li>Captions and transcripts, and an AI summary, when the host uses these features.</li>
      </ul>
      <h2>Live audio and video</h2>
      <p>Audio and video are relayed in real time through our video provider (LiveKit) and are not stored unless the host records. Live captions are produced by your own browser's speech recognition, which may send audio to your browser vendor.</p>
      <h2>How we use it</h2>
      <ul>
        <li>To run the call, admit guests from the waiting room and apply host controls.</li>
        <li>To save recordings to the host's Drive and email notes from the host's domain.</li>
        <li>To create transcripts and summaries with AI models. Meeting content is not used to train AI models.</li>
      </ul>
      <h2>Who controls the data</h2>
      <p>The host owns their meetings, recordings, transcripts and notes. Hosts are responsible for telling participants when a call is recorded or transcribed and for getting any consent the law requires.</p>
      <h2>Retention and deletion</h2>
      <p>Recordings and files stay in the host's Drive until the host deletes them; items in Drive trash are purged after 30 days. Meeting history is kept while the host's account exists. Deleting your account deletes your meetings, recordings and notes.</p>
      <h2>Your choices</h2>
      <ul>
        <li>Turn your camera or microphone off at any time, or leave the call.</li>
        <li>Guests can ask the host, or us, to remove their name or contributions.</li>
      </ul>
      <h2>Contact</h2>
      <p>Questions or requests: <a href={`mailto:${BRAND.supportEmail}?subject=Meets%20privacy`}>{BRAND.supportEmail}</a>.</p>
    </LegalPage>
  ),
});
