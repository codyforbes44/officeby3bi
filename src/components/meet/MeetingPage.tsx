import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { joinAsHost, getJoinToken, getMeetingInfo, joinStatus, requestJoin } from "@/lib/meet.functions";
import { supabase } from "@/integrations/supabase/client";
import { PreJoin } from "./PreJoin";
import { Call } from "./Call";
import { Button } from "@/components/ui/button";

type Info = { code: string; title: string; waitingRoom: boolean; hostName: string };

/** Lobby + call flow shared by /m/$code (meetings) and /r/$slug (personal rooms). */
export function MeetingPage({ code, slug }: { code: string; slug?: boolean }) {
  const [stage, setStage] = useState<"check" | "waiting" | "denied" | "call">("check");
  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [identity, setIdentity] = useState("");
  const [ticket, setTicket] = useState("");
  const [host, setHost] = useState(false);
  const [call, setCall] = useState<{ url: string; token: string; name: string } | null>(null);
  const [joinError, setJoinError] = useState("");
  const getJoinInfo = useServerFn(getMeetingInfo);
  const requestJoinFn = useServerFn(requestJoin);
  const statusFn = useServerFn(joinStatus);
  const tokenFn = useServerFn(getJoinToken);
  const hostFn = useServerFn(joinAsHost);

  useEffect(() => {
    getJoinInfo({ data: slug ? { slug: code } : { code } })
      .then((i) => setInfo(i as unknown as Info))
      .catch((e: any) => setError(e.message ?? "This link doesn't work."));
  }, [code, slug, getJoinInfo]);

  const admit = useCallback(async (name: string, id: string, proof: string) => {
    try {
      const t = await tokenFn({ data: { code, identity: id, ticket: proof, slug: !!slug } });
      setCall({ url: t.url, token: t.token, name: t.name });
      setStage("call");
    } catch (e: any) { setJoinError(e.message ?? "Couldn't join."); setStage("check"); }
  }, [code, slug, tokenFn]);

  const join = useCallback(async (name: string) => {
    setJoinError("");
    // Signed-in users join as host when they own the room; otherwise the guest flow.
    try {
      const { data: session } = await supabase.auth.getSession();
      if (session.session) {
        try {
          const t = await hostFn({ data: { code, name, slug: !!slug } });
          setHost(true);
          setCall({ url: t.url, token: t.token, name: t.name });
          setStage("call");
          return;
        } catch { /* not the owner — continue as guest */ }
      }
    } catch { /* session check failed — continue as guest */ }
    try {
      // The seat belongs to this browser tab: its secret ticket is what lets a refresh resume it.
      const seatKey = `meet-seat:${code}`;
      let saved: { identity?: string; ticket?: string } = {};
      try { saved = JSON.parse(sessionStorage.getItem(seatKey) ?? "{}"); } catch { /* start a new seat */ }
      const resume = typeof saved.identity === "string" && typeof saved.ticket === "string" ? { identity: saved.identity, ticket: saved.ticket } : {};
      const info = await requestJoinFn({ data: { code, name, slug: !!slug, ...resume } });
      try { sessionStorage.setItem(seatKey, JSON.stringify({ identity: info.identity, ticket: info.ticket })); } catch { /* private mode */ }
      setIdentity(info.identity);
      setTicket(info.ticket);
      if (info.status === "admitted") await admit(name, info.identity, info.ticket);
      else if (info.status === "denied") setStage("denied");
      else setStage("waiting");
    } catch (e: any) { setJoinError(e.message ?? "Couldn't join."); }
  }, [code, slug, requestJoinFn, admit, hostFn]);

  useEffect(() => {
    if (stage !== "waiting") return;
    const t = setInterval(async () => {
      try {
        const s = await statusFn({ data: { code, identity, ticket, slug: !!slug } });
        if (s.status === "admitted") await admit("", identity, ticket);
        if (s.status === "denied") setStage("denied");
      } catch {}
    }, 3000);
    return () => clearInterval(t);
  }, [stage, code, identity, ticket, slug, statusFn, admit, call]);

  if (error) return <div className="public-electric home-signal grid min-h-dvh place-items-center bg-background text-sm text-foreground">{error}</div>;
  if (!info) return <div className="public-electric home-signal grid min-h-dvh place-items-center bg-background text-sm text-foreground">Loading…</div>;

  if (stage === "call" && call) {
    return <Call url={call.url} token={call.token} code={info.code} name={call.name} isHost={host} role={host ? "host" : "guest"} onLeave={() => { setStage("check"); setCall(null); setHost(false); }} />;
  }
  if (stage === "waiting") {
    return (
      <div className="public-electric home-signal grid min-h-dvh place-items-center bg-background p-6 text-center text-foreground">
        <div className="space-y-3 max-w-sm">
          <div className="mx-auto h-10 w-10 rounded-full border-2 border-primary border-t-transparent animate-spin" />
          <h1 className="text-lg font-semibold">Waiting for {info.hostName}…</h1>
          <p className="text-sm text-muted-foreground">You'll join as soon as the host lets you in. You can leave this tab open.</p>
          <Button variant="outline" onClick={() => setStage("check")}>Back</Button>
        </div>
      </div>
    );
  }
  if (stage === "denied") {
    return (
      <div className="public-electric home-signal grid min-h-dvh place-items-center bg-background p-6 text-center text-foreground">
        <div className="space-y-3 max-w-sm">
          <h1 className="text-lg font-semibold">The host declined your request.</h1>
          <Button variant="outline" onClick={() => setStage("check")}>Try again</Button>
        </div>
      </div>
    );
  }
  return (
    <div className="public-electric home-signal min-h-dvh bg-background text-foreground">
      <div className="relative pt-8 pb-2 text-center">
        <h1 className="text-lg font-semibold">{info.title}</h1>
        <p className="text-sm text-muted-foreground">Hosted by {info.hostName}</p>
      </div>
      <PreJoin defaultName={info.hostName === "Host" ? "" : ""} onJoin={(n) => join(n)} />
      {joinError && <p className="text-sm text-red-500 text-center pb-4">{joinError}</p>}
    </div>
  );
}
