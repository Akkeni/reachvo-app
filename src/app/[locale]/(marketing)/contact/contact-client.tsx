"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Mail, MessageCircle, Building2 } from "lucide-react";
import { toast } from "sonner";

export default function ContactClient() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-20 sm:px-6">
      <div className="text-center">
        <h1 className="text-4xl font-bold tracking-tight md:text-5xl">Get in touch</h1>
        <p className="mt-3 text-muted-foreground">We'd love to hear from you. Most replies within a few hours.</p>
      </div>
      <div className="mt-12 grid gap-6 md:grid-cols-3">
        {[
          { icon: MessageCircle, title: "Sales", text: "sales@reachvo.com" },
          { icon: Mail, title: "Support", text: "support@reachvo.com" },
          { icon: Building2, title: "Partnerships", text: "partners@reachvo.com" },
        ].map((c) => (
          <Card key={c.title} className="border-border/60">
            <CardContent className="p-6">
              <c.icon className="h-5 w-5 text-primary" />
              <h3 className="mt-3 font-semibold">{c.title}</h3>
              <p className="text-sm text-muted-foreground">{c.text}</p>
            </CardContent>
          </Card>
        ))}
      </div>
      <Card className="mx-auto mt-10 max-w-2xl border-border/60">
        <CardContent className="p-8">
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              toast.success("Message sent — we'll be in touch soon.");
            }}
          >
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Name</Label>
                <Input id="name" required />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email</Label>
                <Input id="email" type="email" required />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="company">Company</Label>
              <Input id="company" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="msg">How can we help?</Label>
              <Textarea id="msg" rows={5} required />
            </div>
            <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground">Send message</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
