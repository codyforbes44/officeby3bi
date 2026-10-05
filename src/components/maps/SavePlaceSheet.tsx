import { Briefcase, Home, Star, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Drawer, DrawerContent, DrawerDescription, DrawerFooter, DrawerHeader, DrawerTitle } from "@/components/ui/drawer";
import { Input } from "@/components/ui/input";

const QUICK = [{ l: "Home", i: Home }, { l: "Work", i: Briefcase }, { l: "Customer", i: User }] as const;

export function SavePlaceSheet({ open, placeName, onOpenChange, onSave }: {
  open: boolean; placeName: string; onOpenChange: (o: boolean) => void; onSave: (label: string) => void;
}) {
  const [label, setLabel] = useState(placeName);
  useEffect(() => { if (open) setLabel(placeName); }, [open, placeName]);
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerContent className="public-electric border-primary/20 bg-card text-foreground">
        <form onSubmit={(e) => { e.preventDefault(); onSave(label.trim() || placeName); }} className="mx-auto w-full max-w-md">
          <DrawerHeader>
            <DrawerTitle className="flex items-center gap-2"><Star className="h-5 w-5 text-primary" aria-hidden /> Save place</DrawerTitle>
            <DrawerDescription className="truncate">{placeName}</DrawerDescription>
          </DrawerHeader>
          <div className="space-y-3 px-4">
            <div className="flex flex-wrap gap-2">
              {QUICK.map(({ l, i: Icon }) => (
                <button key={l} type="button" onClick={() => setLabel(l)} aria-pressed={label === l}
                  className={`flex min-h-11 items-center gap-2 rounded-full border px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${label === l ? "border-primary bg-primary/15 text-primary" : "border-border bg-card"}`}>
                  <Icon className="h-4 w-4" aria-hidden /> {l}
                </button>
              ))}
            </div>
            <label className="block text-sm font-medium" htmlFor="save-label">Label</label>
            <Input id="save-label" value={label} onChange={(e) => setLabel(e.target.value)} maxLength={80} className="h-12 text-base" />
          </div>
          <DrawerFooter className="flex-row gap-2 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <Button type="button" variant="outline" className="h-12 flex-1" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" className="h-12 flex-1">Save</Button>
          </DrawerFooter>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
