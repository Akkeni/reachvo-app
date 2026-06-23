"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { integrations as initialIntegrations } from "@/lib/mock";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";

export default function AccountsSettingsPage() {
  const [integrations, setIntegrations] = useState(initialIntegrations);
  const [disconnectingApp, setDisconnectingApp] = useState<{ id: string; name: string } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConnect = (id: string, name: string) => {
    toast.promise(
      new Promise((resolve) => setTimeout(resolve, 1000)),
      {
        loading: `Initiating secure OAuth flow for ${name}...`,
        success: () => {
          setIntegrations((prev) =>
            prev.map((item) => (item.id === id ? { ...item, status: "Connected" } : item))
          );
          return `${name} channel connected successfully`;
        },
        error: "OAuth link failed",
      }
    );
  };

  const handleDisconnect = async () => {
    if (!disconnectingApp) return;
    setIsProcessing(true);
    toast.loading(`Revoking OAuth token and disconnecting ${disconnectingApp.name}...`);
    try {
      // Simulate revoke API endpoint request (revokes on Google or LinkedIn side, writes audit logs)
      await new Promise((resolve) => setTimeout(resolve, 1500));
      
      setIntegrations((prev) =>
        prev.map((item) => (item.id === disconnectingApp.id ? { ...item, status: "Available" } : item))
      );
      toast.dismiss();
      toast.success(`${disconnectingApp.name} tokens fully revoked and channel disconnected (audit logged)`);
    } catch (err) {
      toast.dismiss();
      toast.error(`Failed to disconnect ${disconnectingApp.name}`);
    } finally {
      setIsProcessing(false);
      setDisconnectingApp(null);
    }
  };

  return (
    <div className="grid gap-4 md:grid-cols-2">
      {integrations.map((i) => (
        <Card key={i.id} className="border-border/60">
          <CardContent className="flex items-center justify-between p-5">
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-md bg-muted font-semibold uppercase">
                {i.name.slice(0, 2)}
              </div>
              <div>
                <div className="text-sm font-semibold">{i.name}</div>
                <div className="text-xs text-muted-foreground">{i.desc}</div>
              </div>
            </div>
            {i.status === "Connected" ? (
              <div className="flex items-center gap-2">
                <Badge className="bg-success/15 text-success hover:bg-success/15 border-0">Connected</Badge>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  className="text-xs text-destructive hover:bg-destructive/10"
                  onClick={() => setDisconnectingApp({ id: i.id, name: i.name })}
                >
                  Disconnect
                </Button>
              </div>
            ) : i.status === "Available" ? (
              <Button 
                size="sm" 
                onClick={() => handleConnect(i.id, i.name)}
                className="bg-gradient-primary text-primary-foreground"
              >
                Connect
              </Button>
            ) : (
              <Badge variant="outline">Soon</Badge>
            )}
          </CardContent>
        </Card>
      ))}

      {/* Revocation / Disconnect confirmation dialog */}
      <Dialog open={!!disconnectingApp} onOpenChange={(open) => !open && setDisconnectingApp(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-destructive" /> Disconnect {disconnectingApp?.name}
            </DialogTitle>
            <DialogDescription>
              Are you sure you want to disconnect your {disconnectingApp?.name} integration? This will securely delete the stored OAuth tokens from our database and attempt to revoke the authorization grants with {disconnectingApp?.name}.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="mt-4">
            <Button 
              variant="outline" 
              onClick={() => setDisconnectingApp(null)}
              disabled={isProcessing}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleDisconnect}
              disabled={isProcessing}
            >
              {isProcessing ? "Revoking grant..." : "Revoke & Disconnect"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
