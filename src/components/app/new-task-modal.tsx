import { useState } from "react";
import { format } from "date-fns";
import {
  Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { CalendarIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { contacts, deals } from "@/lib/crm-mock";
import { toast } from "sonner";

const teammates = [
  { id: "ar", name: "Alex Rivera", initials: "AR" },
  { id: "mw", name: "Maya West", initials: "MW" },
  { id: "ts", name: "Tomás Silva", initials: "TS" },
];

export function NewTaskModal({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [date, setDate] = useState<Date | undefined>(new Date());

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader><DialogTitle>New Task</DialogTitle></DialogHeader>
        <div className="space-y-4 py-2">
          <div className="space-y-1.5">
            <Label>Title</Label>
            <Input placeholder="Follow up with…" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Contact <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Search contact" /></SelectTrigger>
                <SelectContent>
                  {contacts.map((c) => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label>Deal <span className="text-xs text-muted-foreground">(optional)</span></Label>
              <Select>
                <SelectTrigger><SelectValue placeholder="Link to deal" /></SelectTrigger>
                <SelectContent>
                  {deals.map((d) => <SelectItem key={d.id} value={d.id}>{d.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label>Due date</Label>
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
              <Label>Time</Label>
              <Input type="time" defaultValue="09:00" />
            </div>
          </div>
          <div className="space-y-2">
            <Label>Type</Label>
            <RadioGroup defaultValue="manual" className="flex gap-4">
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="auto" /> Auto</label>
              <label className="flex items-center gap-2 text-sm"><RadioGroupItem value="manual" /> Manual</label>
            </RadioGroup>
          </div>
          <div className="space-y-1.5">
            <Label>Description</Label>
            <Textarea rows={3} placeholder="Add details…" />
          </div>
          <div className="space-y-1.5">
            <Label>Assign to</Label>
            <Select defaultValue="ar">
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {teammates.map((u) => (
                  <SelectItem key={u.id} value={u.id}>
                    <div className="flex items-center gap-2">
                      <Avatar className="h-5 w-5"><AvatarFallback className="bg-gradient-primary text-[9px] text-primary-foreground">{u.initials}</AvatarFallback></Avatar>
                      {u.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button className="bg-gradient-primary text-primary-foreground" onClick={() => { toast.success("Task created"); onOpenChange(false); }}>Create Task</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
