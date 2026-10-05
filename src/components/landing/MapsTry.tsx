import { useNavigate } from "@tanstack/react-router";
import { ArrowRight, Search } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** "Try it now" search on the Maps product page — opens the Maps app with the query. */
export function MapsTry() {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  return (
    <form role="search" onSubmit={(e) => { e.preventDefault(); const v = q.trim(); navigate({ to: "/maps", search: v ? { q: v } : {} }); }} className="max-w-xl">
      <label htmlFor="maps-try" className="text-sm font-medium">Try it now — no account needed</label>
      <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input id="maps-try" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search a business or address" enterKeyHint="search" autoComplete="off" className="h-12 rounded-xl bg-card pl-9 text-base" />
        </div>
        <Button type="submit" className="h-12 gap-2 px-5">Open in Maps <ArrowRight className="h-4 w-4" aria-hidden /></Button>
      </div>
    </form>
  );
}
