import { useState, useEffect } from "react";
import { useLocation, useParams } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileText } from "lucide-react";
import { toast } from "sonner";

export default function EditGeneralWork() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [, setLocation] = useLocation();

  const { data: work, isLoading } = trpc.generalWork.get.useQuery(
    { id: String(id) },
    { enabled: !!id }
  );

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    workType: "consultation" as any,
    status: "pending" as "pending" | "in_progress" | "completed" | "cancelled",
    priority: "medium" as "low" | "medium" | "high" | "urgent",
    fee: 0,
    paid: 0,
    paymentStatus: "unpaid" as "unpaid" | "partial" | "paid",
    startDate: "",
    dueDate: "",
    completionDate: "",
  });

  useEffect(() => {
    if (work) {
      setFormData({
        title: work.title || "",
        description: work.description || "",
        workType: work.workType || "consultation",
        status: work.status || "pending",
        priority: work.priority || "medium",
        fee: work.fee || 0,
        paid: work.paid || 0,
        paymentStatus: work.paymentStatus || "unpaid",
        startDate: work.startDate ? new Date(work.startDate).toISOString().split('T')[0] : "",
        dueDate: work.dueDate ? new Date(work.dueDate).toISOString().split('T')[0] : "",
        completionDate: work.completionDate ? new Date(work.completionDate).toISOString().split('T')[0] : "",
      });
    }
  }, [work]);

  const updateWorkMutation = trpc.generalWork.update.useMutation({
    onSuccess: () => {
      toast.success(t("workUpdated"));
      setLocation(`/general-work/${id}`);
    },
    onError: (error) => {
      toast.error(`${t("error")}: ${error.message}`);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkMutation.mutate({
      id: String(id),
      title: formData.title,
      description: formData.description,
      status: formData.status,
      priority: formData.priority,
      fee: formData.fee,
      paid: formData.paid,
      paymentStatus: formData.paymentStatus,
      startDate: formData.startDate ? new Date(formData.startDate) : undefined,
      dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
      completionDate: formData.completionDate ? new Date(formData.completionDate) : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!work) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{t("workNotFound")}</h2>
          <Button onClick={() => setLocation("/general-work")}>
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("backToGeneralWork")}
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setLocation(`/general-work/${id}`)}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{t("editWork")}</h1>
          <p className="text-muted-foreground">{t("updateWorkInformation")}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Work Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t("workInformation")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="title">{t("title")} *</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">{t("description")}</Label>
              <Textarea
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="status">{t("status")}</Label>
                <Select
                  value={formData.status}
                  onValueChange={(value: any) => setFormData({ ...formData, status: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="pending">{t("pending")}</SelectItem>
                    <SelectItem value="in_progress">{t("in_progress")}</SelectItem>
                    <SelectItem value="completed">{t("completed")}</SelectItem>
                    <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="priority">{t("priority")}</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(value: any) => setFormData({ ...formData, priority: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">{t("low")}</SelectItem>
                    <SelectItem value="medium">{t("medium")}</SelectItem>
                    <SelectItem value="high">{t("high")}</SelectItem>
                    <SelectItem value="urgent">{t("urgent")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="startDate">{t("startDate")}</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="dueDate">{t("dueDate")}</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={formData.dueDate}
                  onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="completionDate">{t("completionDate")}</Label>
                <Input
                  id="completionDate"
                  type="date"
                  value={formData.completionDate}
                  onChange={(e) => setFormData({ ...formData, completionDate: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Financial Information */}
        <Card>
          <CardHeader>
            <CardTitle>{t("financialInfo")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-3">
              <div className="space-y-2">
                <Label htmlFor="fee">{t("fee")}</Label>
                <Input
                  id="fee"
                  type="number"
                  value={formData.fee}
                  onChange={(e) => setFormData({ ...formData, fee: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paid">{t("paid")}</Label>
                <Input
                  id="paid"
                  type="number"
                  value={formData.paid}
                  onChange={(e) => setFormData({ ...formData, paid: parseFloat(e.target.value) || 0 })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentStatus">{t("paymentStatus")}</Label>
                <Select
                  value={formData.paymentStatus}
                  onValueChange={(value: any) => setFormData({ ...formData, paymentStatus: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="unpaid">{t("unpaid")}</SelectItem>
                    <SelectItem value="partial">{t("partial")}</SelectItem>
                    <SelectItem value="paid">{t("paid")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation(`/general-work/${id}`)}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={updateWorkMutation.isPending}>
            {updateWorkMutation.isPending ? t("saving") : t("saveChanges")}
          </Button>
        </div>
      </form>
    </div>
  );
}

