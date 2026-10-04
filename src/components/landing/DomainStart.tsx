import { useNavigate } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export const PENDING_DOMAIN_KEY = "3bi-pending-domain";

export function cleanDomain(v: string) {
  return v.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/\/.*$/, "");
}

/** Domain field that starts onboarding: remembers the domain and opens sign-up. */
export function DomainStart({ id }: { id: string }) {
  const navigate = useNavigate();
  const [v, setV] = useState("");
  const domain = cleanDomain(v);
  const valid = /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain);
  return (
    <form
      className="flex w-full max-w-lg flex-col gap-2 sm:flex-row"
      onSubmit={(e) => {
        e.preventDefault();
        if (valid) localStorage.setItem(PENDING_DOMAIN_KEY, domain);
        navigate({ to: "/auth", search: valid ? { domain, mode: "up" } : { mode: "up" } });
      }}
    >
      <label htmlFor={id} className="sr-only">Your domain</label>
      <Input
        id={id}
        inputMode="url"
        autoCapitalize="none"
        autoCorrect="off"
        placeholder="yourbusiness.com"
        value={v}
        onChange={(e) => setV(e.target.value)}
        className="h-12 bg-card text-base"
      />
      <Button type="submit" size="lg" className="h-12 shrink-0 gap-2 px-6 font-semibold">
        Get started <ArrowRight className="h-4 w-4" aria-hidden />
      </Button>
    </form>
  );
}
