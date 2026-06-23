"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { members } from "@/lib/mock";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { UserPlus, Download, Trash2, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

export default function WorkspaceSettingsPage() {
  const [workspaceName, setWorkspaceName] = useState("Reachvo");
  const [workspaceSlug, setWorkspaceSlug] = useState("reachvo");
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);

  const handleExportData = async () => {
    setIsExporting(true);
    toast.info("Preparing workspace data export...");
    try {
      // Simulate calling export API, sanitizing PII, and writing audit logs
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      const mockExportData = {
        workspaceId: "ws_reachvo_123",
        workspaceName: workspaceName,
        createdAt: "2026-01-10T00:00:00Z",
        exportTimestamp: new Date().toISOString(),
        metrics: {
          totalCampaigns: 5,
          activeProspects: 9020
        }
      };

      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(mockExportData, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `${workspaceSlug}-workspace-export.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      toast.success("Workspace data exported successfully (audit logged)");
    } catch (err) {
      toast.error("Data export failed");
    } finally {
      setIsExporting(false);
    }
  };

  const handleDeleteWorkspace = async () => {
    if (deleteConfirmation !== workspaceSlug) {
      toast.error("Please enter the correct workspace slug to confirm deletion.");
      return;
    }

    setIsDeleting(true);
    toast.loading("Initiating cascade workspace wipe...");
    try {
      // Simulate server-side cascade wipe (removing campaigns, prospects, embeddings, and tokens)
      await new Promise((resolve) => setTimeout(resolve, 2000));
      toast.dismiss();
      toast.success("Workspace and all associated customer data fully deleted (audit logged)");
      setDeleteConfirmation("");
    } catch (err) {
      toast.dismiss();
      toast.error("Failed to delete workspace");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Workspace</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="wn">Workspace name</Label>
              <Input 
                id="wn" 
                value={workspaceName} 
                onChange={(e) => setWorkspaceName(e.target.value)} 
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="ws">Slug</Label>
              <Input 
                id="ws" 
                value={workspaceSlug} 
                onChange={(e) => setWorkspaceSlug(e.target.value)} 
              />
            </div>
          </div>
        </CardContent>
        <CardFooter className="border-t border-border/60 pt-4 flex justify-end">
          <Button onClick={() => toast.success("Workspace saved")} className="bg-gradient-primary text-primary-foreground">Save changes</Button>
        </CardFooter>
      </Card>

      <Card className="border-border/60">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle>Members</CardTitle>
          <Dialog>
            <DialogTrigger asChild>
              <Button size="sm" className="bg-gradient-primary text-primary-foreground">
                <UserPlus className="mr-1 h-4 w-4" /> Invite
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Invite a teammate</DialogTitle>
                <DialogDescription>
                  Send an email invite to add a teammate to this workspace.
                </DialogDescription>
              </DialogHeader>
              <form 
                className="space-y-4" 
                onSubmit={(e) => { 
                  e.preventDefault(); 
                  toast.success("Teammate invite sent successfully"); 
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor="ie">Teammate's Email</Label>
                  <Input id="ie" type="email" required placeholder="name@company.com" />
                </div>
                <div className="space-y-1.5">
                  <Label>Workspace Role</Label>
                  <Select defaultValue="member">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="member">Member</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button type="submit" className="w-full bg-gradient-primary text-primary-foreground">
                  Send invite
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          <ul className="divide-y divide-border/60">
            {members.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-3">
                <div className="flex items-center gap-3">
                  <Avatar>
                    <AvatarFallback className="bg-muted text-xs">{m.initials}</AvatarFallback>
                  </Avatar>
                  <div>
                    <div className="text-sm font-medium">{m.name}</div>
                    <div className="text-xs text-muted-foreground">{m.email}</div>
                  </div>
                </div>
                <Badge 
                  variant={m.role === "Owner" ? "default" : "outline"} 
                  className={m.role === "Owner" ? "bg-gradient-primary text-primary-foreground" : ""}
                >
                  {m.role}
                </Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      {/* GDPR Data Controls and Danger Zone */}
      <Card className="border-border/60">
        <CardHeader>
          <CardTitle>Data & Privacy Management</CardTitle>
          <CardDescription>
            Export your workspace data or delete this workspace in compliance with GDPR/CCPA regulations.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-border/60 pb-5">
            <div>
              <div className="text-sm font-medium">Export Workspace Data</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Download a sanitized structured JSON archive of campaigns, settings, and profile info.
              </div>
            </div>
            <Button 
              variant="outline" 
              onClick={handleExportData}
              disabled={isExporting}
            >
              <Download className="mr-2 h-4 w-4" /> Export JSON
            </Button>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <div className="text-sm font-medium text-destructive">Delete Workspace</div>
              <div className="text-xs text-muted-foreground mt-0.5">
                Permanently delete this workspace and perform a cascade wipe of all associated customer data.
              </div>
            </div>
            
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="destructive">
                  <Trash2 className="mr-2 h-4 w-4" /> Delete Workspace
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-destructive">
                    <AlertTriangle className="h-5 w-5" /> Danger Zone: Permanent Deletion
                  </DialogTitle>
                  <DialogDescription>
                    This action CANNOT be undone. It will trigger a complete cascade wipe of all active campaigns, database records, connected channels, and AI vector embeddings.
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4 py-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="slug-confirm">
                      Type the workspace slug <span className="font-mono font-semibold">"{workspaceSlug}"</span> to confirm:
                    </Label>
                    <Input 
                      id="slug-confirm"
                      value={deleteConfirmation} 
                      onChange={(e) => setDeleteConfirmation(e.target.value)} 
                      placeholder={workspaceSlug}
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button 
                    variant="destructive" 
                    onClick={handleDeleteWorkspace}
                    disabled={isDeleting || deleteConfirmation !== workspaceSlug}
                    className="w-full sm:w-auto"
                  >
                    {isDeleting ? "Wiping workspace..." : "Confirm Permanent Deletion"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
