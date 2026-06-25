import { useState } from "react";
import { format } from "date-fns";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { contacts, dealStages } from "@/lib/crm-mock";
import { toast } from "sonner";

export function NewDealModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [prob, setProb] = useState([30]);
  const [contact, setContact] = useState(contacts[0]?.id);

  const submit = () => {
    toast.success("Deal created");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Create Deal</DialogTitle>
          <DialogDescription>Add a new opportunity</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Deal name</Label>
            <Input placeholder="Acme — annual Pro" />
          </div>
          <div className="space-y-1.5">
            <Label>Contact</Label>
            <Select value={contact} onValueChange={setContact}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {contacts.map((c) => (
                  <SelectItem key={c.id} value={c.id}>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-5 w-5"><AvatarFallback className="bg-gradient-primary text-[9px] text-primary-foreground">{c.initials}</AvatarFallback></Avatar>
                      <span>{c.name}</span>
                      <span className="text-xs text-muted-foreground">· {c.company}</span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Pipeline</Label>
              <Select defaultValue="main">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent><SelectItem value="main">Main Pipeline</SelectItem></SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Stage</Label>
              <Select defaultValue="prospect">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {dealStages.filter((s) => s.key !== "won" && s.key !== "lost").map((s) => (
                    <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Deal value</Label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">$</span>
                <Input className="pl-7" type="number" placeholder="0" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Currency</Label>
              <Select defaultValue="USD">
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="USD">USD</SelectItem>
                  <SelectItem value="EUR">EUR</SelectItem>
                  <SelectItem value="GBP">GBP</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Expected close date</Label>
            <Popover>
              <PopoverTrigger asChild>
                <Button variant="outline" className={cn("w-full justify-start text-left font-normal", !date && "text-muted-foreground")}>
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {date ? format(date, "PPP") : "Pick a date"}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar mode="single" selected={date} onSelect={setDate} initialFocus className="pointer-events-auto p-3" />
              </PopoverContent>
            </Popover>
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between"><Label>Probability</Label><span className="text-sm text-muted-foreground">{prob[0]}%</span></div>
            <Slider value={prob} onValueChange={setProb} min={0} max={100} step={5} />
          </div>
          <div className="space-y-1.5">
            <Label>Notes <span className="text-xs text-muted-foreground">(optional)</span></Label>
            <Textarea rows={3} placeholder="Context, next steps, blockers…" />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={submit}>Create Deal</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
