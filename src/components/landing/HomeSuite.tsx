import { Link } from "@tanstack/react-router";
import { ArrowRight, Check } from "lucide-react";
import { useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { PRODUCTS, type ProductId } from "./products";

const IMAGES: Record<ProductId, string> = {
  mail: "/og-mail.jpg?v=11",
  calendar: "/og-calendar.jpg?v=11",
  drive: "/og-drive.jpg?v=11",
  meet: "/og-meet.jpg?v=11",
  maps: "/og-maps.jpg?v=11",
};

/** A stable, keyboard-accessible overview; detailed demos live on product pages. */
export function HomeSuite() {
  const [active, setActive] = useState<ProductId>("mail");
  const tabs = useRef<Array<HTMLButtonElement | null>>([]);
  const product = PRODUCTS.find((item) => item.id === active);
  if (!product) return null;

  function selectTab(index: number) {
    const next = PRODUCTS[index];
    if (!next) return;
    setActive(next.id);
    tabs.current[index]?.focus();
  }

  return (
    <div className="mt-8 sm:mt-10">
      <div role="tablist" aria-label="Explore the five apps" className="grid grid-cols-5 border-b border-border">
        {PRODUCTS.map((item, index) => (
          <Button
            key={item.id}
            ref={(element) => { tabs.current[index] = element; }}
            id={`suite-tab-${item.id}`}
            role="tab"
            aria-selected={active === item.id}
            aria-controls="suite-panel"
            tabIndex={active === item.id ? 0 : -1}
            variant="ghost"
            onClick={() => setActive(item.id)}
            onKeyDown={(event) => {
              let next: number | undefined;
              if (event.key === "ArrowRight") next = (index + 1) % PRODUCTS.length;
              if (event.key === "ArrowLeft") next = (index + PRODUCTS.length - 1) % PRODUCTS.length;
              if (event.key === "Home") next = 0;
              if (event.key === "End") next = PRODUCTS.length - 1;
              if (next === undefined) return;
              event.preventDefault();
              selectTab(next);
            }}
            className="h-20 min-w-0 flex-col gap-2 rounded-none border-b-2 border-transparent px-1 text-xs text-muted-foreground aria-selected:border-primary aria-selected:bg-primary/5 aria-selected:text-primary sm:h-16 sm:flex-row sm:gap-3 sm:text-sm"
          >
            <item.icon className="size-5 shrink-0" aria-hidden />{item.short}
          </Button>
        ))}
      </div>
      <div id="suite-panel" role="tabpanel" aria-labelledby={`suite-tab-${active}`} tabIndex={0} className="grid min-w-0 gap-7 pt-7 lg:grid-cols-[1.65fr_1fr] lg:items-center lg:gap-10">
        <div className="overflow-hidden rounded-lg border border-primary/20 bg-card">
          <img src={IMAGES[active]} alt={`${product.name} product overview artwork`} width={1200} height={630} loading="lazy" decoding="async" className="aspect-[1200/630] w-full object-contain" />
        </div>
        <div className="min-w-0 lg:min-h-80">
          <p className="text-xs font-medium text-primary">{product.host}</p>
          <h3 className="mt-3 text-balance font-display text-2xl font-semibold leading-tight sm:text-3xl">{product.tag}</h3>
          <ul className="mt-5 space-y-4">
            {product.points.map((point) => <li key={point} className="flex gap-3 text-sm leading-6 text-muted-foreground"><Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />{point}</li>)}
          </ul>
          <Button asChild variant="outline" className="mt-6 h-11"><Link to={product.to}>Explore {product.short}<ArrowRight className="size-4" aria-hidden /></Link></Button>
        </div>
      </div>
    </div>
  );
}