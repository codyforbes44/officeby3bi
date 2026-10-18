import { createFileRoute } from "@tanstack/react-router";
import { AtSign, Bell, History, Inbox, Paperclip, Shield, ShieldCheck, Smartphone, Sparkles } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";
import { MailShowcase } from "@/components/landing/MailShowcase";
import showcase from "@/assets/mail-showcase.jpg";

export const Route = createFileRoute("/products/mail")({
  staticData: { sitemap: true },
  head: () => productHead("3ʙɪ Mail — Business email on your own domain", "Send and receive as hello@yourbusiness.com. Aliases for every role, AI summaries and replies when you ask, smart spam control — on any device.", "og-mail.jpg"),
  component: () => (
    <ProductPage
      id="mail"
      headline={<>Email on <span className="text-primary">your own domain</span>.</>}
      lead="Send and receive as hello@yourbusiness.com. Aliases for every role, one inbox for all of them, and AI that summarizes and drafts replies — only when you ask."
      note="Live now at inbox.3bi.io — works with the domain you already own."
      showcase={{ src: showcase, alt: "3ʙɪ Mail on a phone and a computer: inbox with unread badge, a message received via sales@, and an AI summary with a Suggest a reply button", width: 1264, height: 848, labels: ["Your own domain", "Aliases", "AI summary", "Spam control", "Attachments", "Install"] }}
      showcaseContent={<div className="mt-6"><MailShowcase /></div>}
      features={[
        { icon: AtSign, t: "Addresses & aliases", d: "Create hello@, sales@ or support@ on any domain you own — all delivered to one inbox." },
        { icon: History, t: "Know which alias", d: "Every message shows the address it came through, plus your history with that contact." },
        { icon: Sparkles, t: "Summarize & reply", d: "One tap gives a short summary and a suggested reply, sent from the right address." },
        { icon: Shield, t: "Spam & unsubscribe", d: "Trusted and blocked senders, a spam folder and one-tap newsletter unsubscribe." },
        { icon: Paperclip, t: "Attachments & Drive", d: "Attach files from Drive or save received ones straight into it." },
        { icon: Bell, t: "Live alerts", d: "New mail appears instantly, with unread badges and optional notifications." },
        { icon: Inbox, t: "Gmail inside 3ʙɪ", d: "Signed in with Google? Read and tidy your Gmail right next to your business mail." },
        { icon: ShieldCheck, t: "Trusted delivery", d: "Signed, verified mail so your messages land in inboxes, not spam." },
        { icon: Smartphone, t: "Install on any device", d: "Add to your home screen on iPhone, Android or computer — it works like an app." },
      ]}
      steps={{ title: "How it works", steps: [
        { t: "Add your domain", d: "Type the domain you already own — no transfer needed." },
        { t: "Copy a few records", d: "Paste them at your domain provider. We check them for you." },
        { t: "Send and receive", d: "Create addresses and aliases and start emailing in minutes." },
      ] }}
      faq={[
        { q: "Can I keep my current email provider?", a: "Yes. You can send from 3ʙɪ while your existing mail keeps working, or move receiving over when you're ready." },
        { q: "Does AI read my email?", a: "Only when you tap Summarize or ask for a reply. Nothing is analyzed in the background." },
        { q: "Can I use more than one domain?", a: "Yes. Add as many domains and addresses as you like, all in one account and one inbox." },
        { q: "Is there a phone app?", a: "Install 3ʙɪ Mail from your browser to your home screen. It opens full-screen and shows new-mail alerts." },
        { q: "How is spam handled?", a: "Suspicious mail goes to Spam. Mark senders as trusted or blocked, and unsubscribe from newsletters in one tap." },
      ]}
    />
  ),
});
