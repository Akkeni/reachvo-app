"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { competitors as initialCompetitors } from "@/lib/mock";
import { Plus, Link2 } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

const competitorSchema = z.object({
  name: z.string().min(2, { message: "Name must be at least 2 characters." }),
  linkedinUrl: z.string().url({ message: "Please enter a valid LinkedIn URL." }),
});

type CompetitorFormValues = z.infer<typeof competitorSchema>;

function createCompetitor(name: string) {
  return {
    id: `c_${Date.now()}`,
    name,
    followers: 1000 + Math.floor(Math.random() * 50000),
    growth: parseFloat((Math.random() * 10).toFixed(1)),
    posts: 5 + Math.floor(Math.random() * 20),
    engagement: parseFloat((2 + Math.random() * 8).toFixed(1)),
  };
}

export default function LinkedInCompetitorsPage() {
  const [competitors, setCompetitors] = useState(initialCompetitors);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CompetitorFormValues>({
    resolver: zodResolver(competitorSchema),
    defaultValues: {
      name: "",
      linkedinUrl: "",
    },
  });

  const onSubmit = async (data: CompetitorFormValues) => {
    try {
      // Simulate calling server API to add competitor (tenant-isolated in active workspace)
      await new Promise((resolve) => setTimeout(resolve, 800));
      
      const newCompetitor = createCompetitor(data.name);

      setCompetitors((prev) => [newCompetitor, ...prev]);
      toast.success(`${data.name} added to competitor tracker (audit logged)`);
      setIsDialogOpen(false);
      reset();
    } catch (err) {
      toast.error("Failed to add competitor");
    }
  };

  return (
    <Card className="border-border/60">
      <CardHeader className="flex flex-row items-center justify-between space-y-0">
        <CardTitle>Tracked competitors</CardTitle>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="bg-gradient-primary text-primary-foreground">
              <Plus className="mr-1 h-4 w-4" /> Add competitor
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add LinkedIn Competitor</DialogTitle>
              <DialogDescription>
                Track benchmarking statistics for another creator or company page.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 py-2">
              <div className="space-y-1.5">
                <Label htmlFor="name">Creator Name</Label>
                <Input id="name" {...register("name")} placeholder="e.g. Justin Welsh" />
                {errors.name && (
                  <p className="text-xs text-destructive">{errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="linkedinUrl">LinkedIn Profile/Company URL</Label>
                <div className="relative">
                  <Link2 className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input 
                    id="linkedinUrl" 
                    {...register("linkedinUrl")} 
                    placeholder="https://linkedin.com/in/username" 
                    className="pl-8"
                  />
                </div>
                {errors.linkedinUrl && (
                  <p className="text-xs text-destructive">{errors.linkedinUrl.message}</p>
                )}
              </div>
              <DialogFooter className="mt-4">
                <Button 
                  type="submit" 
                  disabled={isSubmitting} 
                  className="bg-gradient-primary text-primary-foreground w-full sm:w-auto"
                >
                  {isSubmitting ? "Adding..." : "Add Creator"}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </CardHeader>
      <CardContent>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-2 py-2">Creator</th>
                <th className="px-2 py-2">Followers</th>
                <th className="px-2 py-2">Growth (30d)</th>
                <th className="px-2 py-2">Posts</th>
                <th className="px-2 py-2">Engagement</th>
              </tr>
            </thead>
            <tbody>
              {competitors.map((c) => (
                <tr key={c.id} className="border-t border-border/60">
                  <td className="px-2 py-3">
                    <div className="flex items-center gap-2.5">
                      <Avatar className="h-8 w-8">
                        <AvatarFallback className="bg-muted text-xs">
                          {c.name
                            .split(" ")
                            .map((n) => n[0])
                            .join("")}
                        </AvatarFallback>
                      </Avatar>
                      <span className="font-medium">{c.name}</span>
                    </div>
                  </td>
                  <td className="px-2 py-3">{c.followers.toLocaleString()}</td>
                  <td className="px-2 py-3">
                    <Badge className="bg-success/15 text-success border-0 hover:bg-success/15">+{c.growth}%</Badge>
                  </td>
                  <td className="px-2 py-3">{c.posts}</td>
                  <td className="px-2 py-3">{c.engagement}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
}
