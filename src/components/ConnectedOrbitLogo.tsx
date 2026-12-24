import still from "@/assets/3bi-connected-orbit-logo.png.asset.json";
import base from "@/assets/connected-orbit-base.png.asset.json";
import left from "@/assets/connected-orbit-left.png.asset.json";
import right from "@/assets/connected-orbit-right.png.asset.json";
import nodes from "@/assets/connected-orbit-nodes.png.asset.json";

/** Exact artwork layers; a single five-second sequence, never a looping distraction. */
export function ConnectedOrbitLogo({ size = 28, className = "", alt = "" }: { size?: number; className?: string; alt?: string }) {
  return (
    <span className={`connected-orbit-logo ${className}`} style={{ width: size, height: size }} role={alt ? "img" : undefined} aria-label={alt || undefined} aria-hidden={alt ? undefined : true} data-testid="connected-orbit-logo">
      <img src={still.url} alt="" width={512} height={512} className="orbit-still" />
      <span className="orbit-layers">
        <img src={base.url} alt="" width={512} height={512} />
        <img src={left.url} alt="" width={512} height={512} className="orbit-left" />
        <img src={right.url} alt="" width={512} height={512} className="orbit-right" />
        <img src={nodes.url} alt="" width={512} height={512} className="orbit-nodes" />
        <svg viewBox="0 0 512 512" className="orbit-light" aria-hidden="true"><circle cx="41" cy="257" r="24" /><circle cx="470" cy="257" r="24" /></svg>
      </span>
    </span>
  );
}