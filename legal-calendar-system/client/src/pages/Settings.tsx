import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Bell, Building2, Palette, User } from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export default function Settings() {
  const { data: firm, refetch } = trpc.firm.get.useQuery();
  const updateFirm = trpc.firm.update.useMutation({
    onSuccess: () => {
      toast.success("Settings updated successfully");
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update settings: ${error.message}`);
    },
  });

  const [primaryColor, setPrimaryColor] = useState(firm?.primaryColor || "#1e40af");
  const [secondaryColor, setSecondaryColor] = useState(firm?.secondaryColor || "#3b82f6");
  const [reminderAdvanceNoticeDays, setReminderAdvanceNoticeDays] = useState<number>(
    firm?.reminderAdvanceNoticeDays || 7
  );

  const handleFirmUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateFirm.mutate({
      name: formData.get("name") as string || undefined,
      address: formData.get("address") as string || undefined,
      phone: formData.get("phone") as string || undefined,
      email: formData.get("email") as string || undefined,
      licenseNumber: formData.get("licenseNumber") as string || undefined,
      timezone: formData.get("timezone") as string || undefined,
    });
  };

  const handleThemeUpdate = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    updateFirm.mutate({
      primaryColor,
      secondaryColor,
    });
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Settings</h1>
        <p className="text-muted-foreground mt-1">
          Manage your firm profile and customize your experience
        </p>
      </div>

      <Tabs defaultValue="firm" className="space-y-4">
        <TabsList>
          <TabsTrigger value="firm">
            <Building2 className="mr-2 h-4 w-4" />
            Firm Profile
          </TabsTrigger>
          <TabsTrigger value="reminders">
            <Bell className="mr-2 h-4 w-4" />
            Reminders
          </TabsTrigger>
          <TabsTrigger value="theme">
            <Palette className="mr-2 h-4 w-4" />
            Theme & Branding
          </TabsTrigger>
          <TabsTrigger value="account">
            <User className="mr-2 h-4 w-4" />
            Account
          </TabsTrigger>
        </TabsList>

        <TabsContent value="firm">
          <Card>
            <CardHeader>
              <CardTitle>Firm Information</CardTitle>
              <CardDescription>
                Update your law firm's basic information
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleFirmUpdate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Firm Name</Label>
                  <Input
                    id="name"
                    name="name"
                    defaultValue={firm?.name}
                    placeholder="Your Law Firm Name"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="licenseNumber">License Number</Label>
                  <Input
                    id="licenseNumber"
                    name="licenseNumber"
                    defaultValue={firm?.licenseNumber || ""}
                    placeholder="Professional license number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    name="address"
                    defaultValue={firm?.address || ""}
                    placeholder="Firm address"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">Phone</Label>
                    <Input
                      id="phone"
                      name="phone"
                      type="tel"
                      defaultValue={firm?.phone || ""}
                      placeholder="+971 XX XXX XXXX"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="email">Email</Label>
                    <Input
                      id="email"
                      name="email"
                      type="email"
                      defaultValue={firm?.email || ""}
                      placeholder="contact@firm.com"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="timezone">Timezone</Label>
                  <Input
                    id="timezone"
                    name="timezone"
                    defaultValue={firm?.timezone}
                    placeholder="e.g., Asia/Dubai"
                  />
                  <p className="text-xs text-muted-foreground">
                    Used for scheduling and reminders
                  </p>
                </div>

                <Button type="submit" disabled={updateFirm.isPending}>
                  {updateFirm.isPending ? "Saving..." : "Save Changes"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reminders">
          <Card>
            <CardHeader>
              <CardTitle>Reminder Settings</CardTitle>
              <CardDescription>
                Configure how and when you receive reminders
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={(e) => {
                e.preventDefault();
                updateFirm.mutate({ reminderAdvanceNoticeDays });
              }} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="advanceNotice">Advance Notice Days</Label>
                  <Input
                    id="advanceNotice"
                    type="number"
                    min="1"
                    max="30"
                    value={reminderAdvanceNoticeDays}
                    onChange={(e) => setReminderAdvanceNoticeDays(parseInt(e.target.value) || 7)}
                    className="max-w-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Number of days before a deadline to show reminders. For example, if set to 7 days, 
                    you'll be reminded 7 days before an appeal deadline expires.
                  </p>
                </div>

                <div className="p-4 border rounded-lg bg-muted/50">
                  <p className="text-sm font-medium mb-2">Example</p>
                  <p className="text-sm text-muted-foreground">
                    If a judgment is issued on October 22 and the appeal period is 30 days (expires November 21), 
                    with {reminderAdvanceNoticeDays} days advance notice, you'll be reminded on{" "}
                    <span className="font-medium text-foreground">
                      {new Date(new Date("2025-11-21").getTime() - reminderAdvanceNoticeDays * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>.
                  </p>
                </div>

                <Button type="submit" disabled={updateFirm.isPending}>
                  {updateFirm.isPending ? "Saving..." : "Save Reminder Settings"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="theme">
          <Card>
            <CardHeader>
              <CardTitle>Theme & Branding</CardTitle>
              <CardDescription>
                Customize the appearance of your legal case management system
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleThemeUpdate} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="logo">Firm Logo URL</Label>
                  <Input
                    id="logo"
                    name="logo"
                    type="url"
                    defaultValue={firm?.logo || ""}
                    placeholder="https://example.com/logo.png"
                  />
                  <p className="text-xs text-muted-foreground">
                    Enter a URL to your firm's logo image
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="primaryColor">Primary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="primaryColor"
                        name="primaryColor"
                        type="color"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        className="w-20 h-10"
                      />
                      <Input
                        type="text"
                        value={primaryColor}
                        onChange={(e) => setPrimaryColor(e.target.value)}
                        placeholder="#1e40af"
                        className="flex-1"
                      />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="secondaryColor">Secondary Color</Label>
                    <div className="flex gap-2">
                      <Input
                        id="secondaryColor"
                        name="secondaryColor"
                        type="color"
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        className="w-20 h-10"
                      />
                      <Input
                        type="text"
                        value={secondaryColor}
                        onChange={(e) => setSecondaryColor(e.target.value)}
                        placeholder="#3b82f6"
                        className="flex-1"
                      />
                    </div>
                  </div>
                </div>

                <div className="p-4 border rounded-lg bg-muted/50">
                  <p className="text-sm font-medium mb-2">Preview</p>
                  <div className="flex gap-2">
                    <div
                      className="h-12 w-12 rounded-lg border-2"
                      style={{ backgroundColor: primaryColor }}
                    />
                    <div
                      className="h-12 w-12 rounded-lg border-2"
                      style={{ backgroundColor: secondaryColor }}
                    />
                  </div>
                </div>

                <Button type="submit" disabled={updateFirm.isPending}>
                  {updateFirm.isPending ? "Saving..." : "Save Theme"}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="account">
          <Card>
            <CardHeader>
              <CardTitle>Account Settings</CardTitle>
              <CardDescription>
                Manage your personal account preferences
              </CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Account settings are managed through your authentication provider.
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

