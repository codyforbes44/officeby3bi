import { createFileRoute } from "@tanstack/react-router";
import { AtSign, Bell, Paperclip, Shield, Smartphone, Sparkles } from "lucide-react";
import { ProductPage, productHead } from "@/components/landing/ProductPage";

export const Route = createFileRoute("/products/mail")({
  head: () => productHead("3ʙɪ Mail — Business email on your own domain", "Send and receive as hello@yourbusiness.com with aliases, AI summaries, suggested replies and smart spam control.", "og-mail.jpg"),
  component: () => (
    <ProductPage
      id="mail"
      headline={<>Email that looks like <span className="text-primary">your business</span>.</>}
      lead="Addresses like hello@yourbusiness.com, aliases for every role, and AI that summarizes and drafts replies — only when you ask."
      features={[
        { icon: AtSign, t: "Addresses & aliases", d: "Create hello@, sales@ or support@ on any domain you own, delivered to one inbox." },
        { icon: Sparkles, t: "Summarize & reply", d: "One tap gives a short summary and a suggested reply from the right address." },
        { icon: Shield, t: "Spam control", d: "Trusted and blocked senders, a spam folder and one-click unsubscribe." },
        { icon: Paperclip, t: "Attachments & Drive", d: "Attach from Drive or save received files straight into it." },
        { icon: Bell, t: "Live alerts", d: "New mail appears instantly with unread badges and notifications." },
        { icon: Smartphone, t: "Install on any device", d: "Add to your home screen on iPhone, Android or desktop." },
      ]}
    />
  ),
});
