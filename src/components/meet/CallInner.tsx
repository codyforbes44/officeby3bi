/**
 * The in-call screen. Everything LiveKit is imported statically here, and this
 * file is ONLY reached through a dynamic import() from ./Call (browser only),
 * so the published server never loads it — same rule as Drive's upload libs.
 */
import "@livekit/components-styles";
import { LiveKitRoom, RoomAudioRenderer, useRoomContext, useTracks } from "@livekit/components-react";
import { RoomEvent, Track } from "livekit-client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useServerFn } from "@tanstack/react-start";
import {
  appendCaptions, decideParticipant, hostAction, listParticipants, setCoHost, startRecording, stopRecording,
} from "@/lib/meet.functions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mic, MicOff, Video, VideoOff, MonitorUp, LayoutGrid, GalleryVertical, Hand, MessageSquare, X, Send, Paperclip, Radio, Users, Crown, Check, Ban, VolumeX, DoorClosed } from "lucide-react";

export type CallProps = {
  url: string; token: string; code: string; name: string;
  isHost: boolean; role: string; onLeave: () => void;
};

type ChatMsg = { name: string; text: string; mine?: boolean };
type Caption = { speaker: string; text: string };

function send(room: RoomLike, obj: unknown, kind: string) {
  room.localParticipant?.publishData(new TextEncoder().encode(JSON.stringify({ k: kind, ...(obj as Record<string, unknown>) })), { reliable: true });
}
type RoomLike = { localParticipant?: { publishData: (b: Uint8Array, o: unknown) => void } };


function Meeting(props: CallProps & { connected: boolean }) {
  const room = useRoomContext();
  const { code, name, isHost, role, onLeave } = props;
  const [layout, setLayout] = useState<"grid" | "speaker">("speaker");
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [hand, setHand] = useState(false);
  const [captions, setCaptions] = useState<Caption[]>([]);
  const [recording, setRecording] = useState(false);
  const [peopleOpen, setPeopleOpen] = useState(false);
  const [waiting, setWaiting] = useState<{ id: string; name: string; status: string; role: string }[]>([]);
  const [toast, setToast] = useState<string>("");
  const capBuf = useRef<Caption[]>([]);
  const listParticipantsFn = useServerFn(listParticipants);
  const decideFn = useServerFn(decideParticipant);
  const actionFn = useServerFn(hostAction);
  const startRecFn = useServerFn(startRecording);
  const stopRecFn = useServerFn(stopRecording);
  const coHostFn = useServerFn(setCoHost);
  const captionsFn = useServerFn(appendCaptions);
  const local = room?.localParticipant;
  const micOn = !!local?.isMicrophoneEnabled;
  const camOn = !!local?.isCameraEnabled;
  const sharing = !!local?.isScreenShareEnabled;

  const tracks = useTracks([Track.Source.Camera, Track.Source.ScreenShare, Track.Source.Microphone], { onlySubscribed: false });
  const speaker = useMemo(() => tracks.find((t: any) => t.source === Track.Source.ScreenShare) ?? tracks[0], [tracks]);

  const showToast = useCallback((t: string) => { setToast(t); setTimeout(() => setToast(""), 2500); }, []);

  // Data channel: chat, hands, captions, shared files.
  useEffect(() => {
    if (!room) return;
    const onData = (payload: Uint8Array, participant: any) => {
      try {
        const m = JSON.parse(new TextDecoder().decode(payload));
        const who = participant?.name ?? participant?.identity ?? "Guest";
        if (m.k === "chat") setMessages((prev) => [...prev.slice(-200), { name: who, text: String(m.text).slice(0, 2000) }]);
        if (m.k === "hand") showToast(`${who} raised a hand ${["✋", "👍", "🎉", "❤️", "😂"][m.e ?? 0] ?? "✋"}`);
        if (m.k === "caption") { setCaptions((prev) => [...prev.slice(-12), { speaker: m.speaker ?? who, text: String(m.text) }]); if (isHost) capBuf.current.push({ speaker: m.speaker ?? who, text: String(m.text) }); }
        if (m.k === "mute-request") room.localParticipant?.setMicrophoneEnabled(false);
      } catch {}
    };
    room.on(RoomEvent.DataReceived, onData);
    return () => { room.off(RoomEvent.DataReceived, onData); };
  }, [room, isHost, showToast]);

  // Host: flush captions to the transcript every 10s.
  useEffect(() => {
    if (!isHost) return;
    const t = setInterval(() => {
      if (capBuf.current.length) {
        const segs = capBuf.current; capBuf.current = [];
        captionsFn({ data: { code, segments: segs as unknown as { speaker: string; text: string; at: string }[] } }).catch(() => {});
      }
    }, 10_000);
    return () => clearInterval(t);
  }, [isHost, code, captionsFn]);

  // Host: waiting-room list.
  useEffect(() => {
    if (!isHost || !peopleOpen) return;
    let stop = false;
    const tick = () => listParticipantsFn({ data: { code } }).then((rows: any) => { if (!stop) setWaiting(rows ?? []); }).catch(() => {});
    tick();
    const t = setInterval(tick, 4000);
    return () => { stop = true; clearInterval(t); };
  }, [isHost, peopleOpen, code, listParticipantsFn]);

  // Live captions (Chrome / Edge / Safari): speak, and text goes to everyone.
  useEffect(() => {
    const W = window as any;
    const SR = W.SpeechRecognition ?? W.webkitSpeechRecognition;
    if (!SR || !micOn) return;
    let want = true;
    const rec = new SR();
    rec.continuous = true; rec.interimResults = true;
    rec.onresult = (e: any) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (r.isFinal) send(room as any, { speaker: name, text: r[0].transcript }, "caption");
      }
    };
    rec.onend = () => { if (want) try { rec.start(); } catch {} };
    try { rec.start(); } catch {}
    return () => { want = false; try { rec.stop(); } catch {} };
  }, [micOn, room, name]);

  const attachFile = async (file: File) => {
    if (file.size > 8 * 1024 * 1024) return showToast("Files in chat are limited to 8 MB.");
    const b64 = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1] ?? ""); r.readAsDataURL(file); });
    send(room as any, { name: file.name, mime: file.type || "application/octet-stream", b64 }, "file");
    showToast("Sent the file to everyone in the call.");
  };

  // Save a chat file that arrived to my Drive (host context) — every participant saves their own copy.
  useEffect(() => {
    if (!room) return;
    const onData = async (payload: Uint8Array) => {
      try {
        const m = JSON.parse(new TextDecoder().decode(payload));
        if (m.k !== "file") return;
        const { data: auth } = await supabase.auth.getUser();
        if (!auth?.user) return;
        showToast(`Saved "${m.name}" to your Drive.`);
        const itemId = crypto.randomUUID();
        const bytes = Uint8Array.from(atob(m.b64), (c) => c.charCodeAt(0));
        await supabase.from("drive_items").insert({ id: itemId, owner_id: auth.user.id, name: m.name, kind: "file", size: bytes.byteLength, mime: m.mime, storage_path: null }).throwOnError();
        await supabase.storage.from("drive").upload(`${auth.user.id}/${itemId}`, bytes, { contentType: m.mime });
      } catch {}
    };
    room.on(RoomEvent.DataReceived, onData as any);
    return () => { room.off(RoomEvent.DataReceived, onData as any); };
  }, [room, showToast]);

  const tile = (t: any, key: string, big: boolean) => {
    const p = t.participant;
    const isLocal = p === local;
    return (
      <div key={key} className={big ? "relative rounded-xl overflow-hidden bg-background-2 border border-border min-h-0" : "relative rounded-lg overflow-hidden bg-background-2 border border-border h-24 w-40 shrink-0"}>
        {t.publication?.isSubscribed && (t.source === Track.Source.Camera || t.source === Track.Source.ScreenShare) && (t as any).track ? (
          <video
            ref={(el) => { if (el && (t as any).track) (t as any).track.attach(el); }}
            muted={isLocal || t.source === Track.Source.ScreenShare}
            autoPlay playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-muted-foreground">
            <span className="h-10 w-10 rounded-full bg-primary/20 text-primary flex items-center justify-center font-semibold">{(p.name ?? "?").slice(0, 1).toUpperCase()}</span>
            <span className="text-xs">{p.name ?? "Guest"}</span>
          </div>
        )}
        <div className="absolute bottom-1 left-1 right-1 flex items-center gap-1 text-[11px] text-white bg-black/50 rounded px-1.5 py-0.5">
          {t.source === Track.Source.ScreenShare && <MonitorUp className="h-3 w-3" />}
          <span className="truncate">{p.name ?? "Guest"}{isLocal ? " (you)" : ""}</span>
          {!p.isMicrophoneEnabled && <MicOff className="h-3 w-3 ml-auto" />}
        </div>
      </div>
    );
  };

  return (
    <div className="secure-electric fixed inset-0 z-50 flex flex-col bg-background text-foreground">
      <header className="app-toolbar flex items-center gap-2 border-b border-border px-4 py-2.5">
        <span className="text-sm font-semibold truncate">{props.code}</span>
        {recording && <span className="flex items-center gap-1 text-[11px] bg-red-600 rounded-full px-2 py-0.5"><Radio className="h-3 w-3 animate-pulse" /> Recording</span>}
        <div className="ml-auto flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => setLayout(layout === "grid" ? "speaker" : "grid")} title="Switch layout">
            {layout === "grid" ? <GalleryVertical className="h-4 w-4" /> : <LayoutGrid className="h-4 w-4" />}
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setPeopleOpen(!peopleOpen)} title="People">
            <Users className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => setChatOpen(!chatOpen)} title="Chat">
            <MessageSquare className="h-4 w-4" />
          </Button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0">
        <main className="flex-1 flex flex-col min-h-0 p-2 gap-2">
          <div className={layout === "speaker" ? "flex-1 min-h-0" : "hidden"}>
            {speaker && tile(speaker, "speaker", true)}
          </div>
          <div className={layout === "grid" ? "flex-1 min-h-0 grid gap-2" : "flex gap-2 overflow-x-auto"}>
            {layout === "grid" ? <div className="grid gap-2 h-full w-full" style={{ gridTemplateColumns: "repeat(auto-fit,minmax(220px,1fr))" }}>
              {tracks.map((t: any, i: number) => tile(t, `${t.participant.identity}-${t.source}-${i}`, true))}
            </div> : tracks.filter((t: any) => t !== speaker).map((t: any, i: number) => tile(t, `strip-${i}`, false))}
          </div>
          {captions.length > 0 && (
            <div className="px-2 pb-1 space-y-0.5 max-h-24 overflow-hidden">
              {captions.slice(-2).map((c, i) => (
                <p key={i} className="text-sm bg-black/60 rounded px-2 py-1 w-fit max-w-full truncate"><b>{c.speaker}</b> {c.text}</p>
              ))}
            </div>
          )}
        </main>

        {peopleOpen && (
          <aside className="app-panel flex min-h-0 w-72 flex-col border-l border-border bg-card max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-20 max-md:w-[min(20rem,88vw)]">
            <div className="app-toolbar flex items-center gap-2 border-b border-border px-3 py-2.5"><Users className="h-4 w-4" /> People <button className="ml-auto" onClick={() => setPeopleOpen(false)}><X className="h-4 w-4" /></button></div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
              {waiting.filter((w) => w.status === "waiting").map((w) => (
                <div key={w.id} className="flex items-center gap-2 rounded-lg bg-muted p-2">
                  <span className="truncate flex-1">{w.name}</span>
                  <button className="p-1 hover:bg-neutral-700 rounded" title="Admit" onClick={() => decideFn({ data: { id: w.id, admit: true } }).then(() => listParticipantsFn({ data: { code } }).then((rows: any) => setWaiting(rows ?? [])).catch(() => {}))}><Check className="h-4 w-4 text-green-400" /></button>
                  <button className="p-1 hover:bg-neutral-700 rounded" title="Deny" onClick={() => decideFn({ data: { id: w.id, admit: false } }).then(() => listParticipantsFn({ data: { code } }).then((rows: any) => setWaiting(rows ?? [])).catch(() => {}))}><Ban className="h-4 w-4 text-red-400" /></button>
                </div>
              ))}
              {waiting.filter((w) => w.status === "admitted").map((w) => (
                <div key={w.id} className="flex items-center gap-2 px-2 py-1.5">
                  <span className="truncate flex-1">{w.name}{w.role === "host" ? " (host)" : w.role === "co_host" ? " (co-host)" : ""}</span>
                  {isHost && w.role === "guest" && (
                    <>
                      <button className="p-1 hover:bg-neutral-700 rounded" title="Co-host" onClick={() => coHostFn({ data: { id: w.id, coHost: true } }).then(() => showToast("Made co-host (takes effect on next join)"))}><Crown className="h-3.5 w-3.5" /></button>
                      <button className="p-1 hover:bg-neutral-700 rounded" title="Mute" onClick={() => { send(room as any, { i: w.name }, "mute-request"); actionFn({ data: { code, action: "mute", identity: w.name } }).catch(() => {}); }}><VolumeX className="h-3.5 w-3.5" /></button>
                      <button className="p-1 hover:bg-neutral-700 rounded" title="Remove" onClick={() => actionFn({ data: { code, action: "remove", identity: w.name } }).catch(() => {})}><DoorClosed className="h-3.5 w-3.5 text-red-400" /></button>
                    </>
                  )}
                </div>
              ))}
              {waiting.length === 0 && <p className="text-muted-foreground">Only you right now.</p>}
              {isHost && (
                <div className="pt-3 space-y-2 border-t border-neutral-700">
                  <Button className="w-full" variant={recording ? "destructive" : "secondary"} onClick={() => {
                    const fn = recording ? stopRecFn : startRecFn;
                    fn({ data: { code } }).then(() => setRecording(!recording)).catch((e: any) => showToast(e.message ?? "Recording failed"));
                  }}>
                    <Radio className="h-4 w-4" /> {recording ? "Stop recording" : "Record meeting"}
                  </Button>
                  <Button className="w-full" variant="secondary" onClick={() => actionFn({ data: { code, action: "end" } }).then(onLeave).catch(() => {})}>End for everyone</Button>
                </div>
              )}
            </div>
          </aside>
        )}

        {chatOpen && (
          <aside className="app-panel flex min-h-0 w-72 flex-col border-l border-border bg-card max-md:absolute max-md:inset-y-0 max-md:right-0 max-md:z-20 max-md:w-[min(20rem,88vw)]">
            <div className="app-toolbar flex items-center gap-2 border-b border-border px-3 py-2.5"><MessageSquare className="h-4 w-4" /> Chat <button className="ml-auto" onClick={() => setChatOpen(false)}><X className="h-4 w-4" /></button></div>
            <div className="flex-1 overflow-y-auto p-3 space-y-2 text-sm">
              {messages.map((m, i) => (
                <div key={i} className="text-sm"><b className="text-primary">{m.name}</b><p className="break-words whitespace-pre-wrap">{m.text}</p></div>
              ))}
              {messages.length === 0 && <p className="text-muted-foreground">Messages stay in the call. Files sent here are saved to your Drive.</p>}
            </div>
            <div className="flex items-center gap-1 p-2 border-t border-neutral-700">
              <label className="p-1.5 cursor-pointer rounded hover:bg-neutral-700"><Paperclip className="h-4 w-4" /><input type="file" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) attachFile(f); e.currentTarget.value = ""; }} /></label>
              <Input className="border-border bg-muted text-sm" value={draft} onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && draft.trim()) { send(room as any, { text: draft }, "chat"); setMessages((p) => [...p, { name: `${name} (you)`, text: draft }]); setDraft(""); } }} placeholder="Message…" />
              <Button size="icon" variant="ghost" onClick={() => { if (draft.trim()) { send(room as any, { text: draft }, "chat"); setMessages((p) => [...p, { name: `${name} (you)`, text: draft }]); setDraft(""); } }}><Send className="h-4 w-4" /></Button>
            </div>
          </aside>
        )}
      </div>

      <footer className="app-toolbar flex items-center justify-center gap-2 border-t border-border px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3">
        <Button size="icon" variant={micOn ? "secondary" : "destructive"} onClick={() => local?.setMicrophoneEnabled(!micOn)} title="Mic">{micOn ? <Mic className="h-5 w-5" /> : <MicOff className="h-5 w-5" />}</Button>
        <Button size="icon" variant={camOn ? "secondary" : "destructive"} onClick={() => local?.setCameraEnabled(!camOn)} title="Camera">{camOn ? <Video className="h-5 w-5" /> : <VideoOff className="h-5 w-5" />}</Button>
        <Button size="icon" variant={sharing ? "default" : "secondary"} onClick={() => local?.setScreenShareEnabled(!sharing)} title="Share screen (with sound)"><MonitorUp className="h-5 w-5" /></Button>
        <Button size="icon" variant={hand ? "default" : "secondary"} onClick={() => { const next = !hand; setHand(next); send(room as any, { e: hand ? 0 : Math.floor(Math.random() * 5) }, "hand"); }} title="Raise hand / react"><Hand className="h-5 w-5" /></Button>
        <Button size="icon" variant="destructive" onClick={onLeave} title="Leave"><X className="h-5 w-5" /></Button>
      </footer>

      {toast && <div className="absolute top-14 left-1/2 -translate-x-1/2 bg-neutral-800 text-white text-sm rounded-full px-4 py-1.5 shadow">{toast}</div>}
    </div>
  );
}

/** Wrapped by <LiveKitRoom>. */
export function CallInner(props: CallProps) {
  return (
    <LiveKitRoom token={props.token} serverUrl={props.url} audio video
      className="h-full" data-lk-theme="default" style={{ height: "100dvh" }} onDisconnected={props.onLeave}>
      <RoomAudioRenderer />
      <Meeting {...props} connected />
    </LiveKitRoom>
  );
}
