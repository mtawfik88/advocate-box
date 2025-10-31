import { useState, useEffect } from "react";
import { useLocation, useSearch } from "wouter";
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
import { useTranslation } from 'react-i18next';
import { AdditionalPartiesForm } from '@/components/AdditionalPartiesForm';
import { AdditionalClientsForm } from '@/components/AdditionalClientsForm';
import { ArrowLeft, Briefcase } from "lucide-react";
import { toast } from "sonner";

export default function AddGeneralWork() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();
  const searchParams = new URLSearchParams(useSearch());
  const prefilledClientId = searchParams.get("clientId");
  const prefilledClientName = searchParams.get("clientName");

  const [formData, setFormData] = useState({
    clientId: prefilledClientId || "",
    title: "",
    description: "",
    workType: "consultation" as string,
    status: "pending" as "pending" | "in_progress" | "completed" | "cancelled",
    fee: 0,
    paidAmount: 0,
    paymentStatus: "unpaid" as "unpaid" | "partial" | "paid",
    dueDate: "",
  });

  const [additionalParties, setAdditionalParties] = useState<Array<{
    name: string;
    capacity?: string;
    phone?: string;
    email?: string;
    address?: string;
  }>>([]);

  const [additionalClients, setAdditionalClients] = useState<Array<{
    name: string;
    capacity?: string;
    phone?: string;
    email?: string;
    address?: string;
  }>>([]);

  const [caseData, setCaseData] = useState({
    caseNumber: "",
    title: "",
    caseYear: new Date().getFullYear(),
    court: "",
    judge: "",
    caseType: "civil" as "civil" | "criminal" | "commercial" | "labor" | "family" | "administrative" | "other",
    priority: "medium" as "low" | "medium" | "high" | "urgent",
    description: "",
    clientCapacity: "",
    opposingParty: "",
    opposingPartyCapacity: "",
    opposingPartyPhone: "",
    opposingPartyEmail: "",
    opposingPartyAddress: "",
    filingDate: "",
    poaExpiryDate: "",
  });

  const { data: clients } = trpc.clients.list.useQuery({
    limit: 1000,
  });

  const createWorkMutation = trpc.generalWork.create.useMutation({
    onSuccess: () => {
      toast.success(t("workCreated"));
      setLocation("/general-work");
    },
    onError: (error) => {
      toast.error(`${t("error")}: ${error.message}`);
    },
  });

  const createCaseMutation = trpc.cases.create.useMutation({
    onSuccess: () => {
      toast.success(t("caseCreated"));
      setLocation("/cases");
    },
    onError: (error) => {
      toast.error(`${t("error")}: ${error.message}`);
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.clientId) {
      toast.error(t("pleaseSelectClient"));
      return;
    }

    try {
      if (formData.workType === "case_work") {
        // Create case
        const client = clients?.find((c: any) => c.id === formData.clientId);
        if (!client) {
          toast.error(t("clientNotFound"));
          return;
        }
        await createCaseMutation.mutateAsync({
          ...caseData,
          clientId: client.id,
          clientName: client.name,
          clientType: client.clientType,
          clientPhone: client.phone,
          clientEmail: client.email,
          clientAddress: client.address,
          status: "active",
          priority: caseData.priority,
          filingDate: caseData.filingDate ? new Date(caseData.filingDate) : new Date(),
          poaExpiryDate: caseData.poaExpiryDate ? new Date(caseData.poaExpiryDate) : undefined,
          additionalClients: additionalClients.length > 0 ? additionalClients : undefined,
          additionalParties: additionalParties.length > 0 ? additionalParties : undefined,
        });
      } else {
        // Create general work
        const { paidAmount, paymentStatus, ...workData } = formData;
        await createWorkMutation.mutateAsync({
          ...workData,
          workType: formData.workType as any,
          fee: Number(formData.fee),
          dueDate: formData.dueDate ? new Date(formData.dueDate) : undefined,
        });
      }
    } catch (error) {
      console.error("Error creating work:", error);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center gap-4 mb-6">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setLocation("/general-work")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{t("addGeneralWork")}</h1>
          <p className="text-muted-foreground">{t("addGeneralWorkDescription")}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              {t("workInformation")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Client Selection */}
            <div className="space-y-2">
              <Label htmlFor="clientId">{t("selectClient")} *</Label>
              {prefilledClientName ? (
                <div className="flex items-center gap-2">
                  <Input
                    value={prefilledClientName}
                    disabled
                    className="flex-1"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setFormData({ ...formData, clientId: "" });
                      setLocation("/general-work/add");
                    }}
                  >
                    {t("change")}
                  </Button>
                </div>
              ) : (
                <Select
                  value={formData.clientId}
                  onValueChange={(value) =>
                    setFormData({ ...formData, clientId: value })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectClient")} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients?.map((client: any) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} ({client.clientNumber})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>

            {/* Work Type */}
            <div className="space-y-2">
              <Label htmlFor="workType">{t("workType")} *</Label>
              <Select
                value={formData.workType}
                onValueChange={(value) =>
                  setFormData({ ...formData, workType: value })
                }
                required
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="case_work">{t("caseWork")}</SelectItem>
                  <SelectItem value="consultation">{t("consultation")}</SelectItem>
                  <SelectItem value="legal_notice">{t("legalNotice")}</SelectItem>
                  <SelectItem value="contract_drafting">{t("contractDrafting")}</SelectItem>
                  <SelectItem value="contract_review">{t("contractReview")}</SelectItem>
                  <SelectItem value="legal_opinion">{t("legalOpinion")}</SelectItem>
                  <SelectItem value="document_translation">{t("documentTranslation")}</SelectItem>
                  <SelectItem value="notarization">{t("notarization")}</SelectItem>
                  <SelectItem value="registration">{t("registration")}</SelectItem>
                  <SelectItem value="other">{t("other")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Case-specific fields */}
            {formData.workType === "case_work" ? (
              <>
                <div className="space-y-2">
                  <Label htmlFor="caseNumber">{t("caseNumber")} *</Label>
                  <Input
                    id="caseNumber"
                    value={caseData.caseNumber}
                    onChange={(e) =>
                      setCaseData({ ...caseData, caseNumber: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="title">{t("caseTitle")} *</Label>
                  <Input
                    id="title"
                    value={caseData.title}
                    onChange={(e) =>
                      setCaseData({ ...caseData, title: e.target.value })
                    }
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="caseYear">{t("caseYear")} *</Label>
                  <Input
                    id="caseYear"
                    type="number"
                    min="1900"
                    max="2100"
                    value={caseData.caseYear}
                    onChange={(e) =>
                      setCaseData({ ...caseData, caseYear: parseInt(e.target.value) || new Date().getFullYear() })
                    }
                    required
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="court">{t("court")}</Label>
                    <Input
                      id="court"
                      value={caseData.court}
                      onChange={(e) =>
                        setCaseData({ ...caseData, court: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="caseType">{t("caseType")}</Label>
                    <Select
                      value={caseData.caseType}
                      onValueChange={(value: any) =>
                        setCaseData({ ...caseData, caseType: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="civil">{t("civil")}</SelectItem>
                        <SelectItem value="criminal">{t("criminal")}</SelectItem>
                        <SelectItem value="commercial">{t("commercial")}</SelectItem>
                        <SelectItem value="labor">{t("labor")}</SelectItem>
                        <SelectItem value="family">{t("family")}</SelectItem>
                        <SelectItem value="administrative">{t("administrative")}</SelectItem>
                        <SelectItem value="other">{t("other")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="caseDescription">{t("description")}</Label>
                  <Textarea
                    id="caseDescription"
                    value={caseData.description}
                    onChange={(e) =>
                      setCaseData({ ...caseData, description: e.target.value })
                    }
                    rows={4}
                  />
                </div>

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="judge">{t("judge")}</Label>
                    <Input
                      id="judge"
                      value={caseData.judge}
                      onChange={(e) =>
                        setCaseData({ ...caseData, judge: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="priority">{t("priority")}</Label>
                    <Select
                      value={caseData.priority}
                      onValueChange={(value: any) =>
                        setCaseData({ ...caseData, priority: value })
                      }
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

                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="filingDate">{t("filingDate")}</Label>
                    <Input
                      id="filingDate"
                      type="date"
                      value={caseData.filingDate}
                      onChange={(e) =>
                        setCaseData({ ...caseData, filingDate: e.target.value })
                      }
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="clientCapacity">{t("clientCapacity")}</Label>
                    <Input
                      id="clientCapacity"
                      value={caseData.clientCapacity}
                      onChange={(e) =>
                        setCaseData({ ...caseData, clientCapacity: e.target.value })
                      }
                      placeholder={t("clientCapacityPlaceholder")}
                    />
                  </div>
                </div>

                {/* Additional Clients */}
                <div className="space-y-4 pt-4 border-t">
                  <AdditionalClientsForm
                    clients={additionalClients}
                    onChange={setAdditionalClients}
                  />
                </div>

                {/* Opposing Party Information */}
                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-semibold text-sm">{t("opposingPartyInformation")}</h4>
                  
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="opposingParty">{t("opposingPartyName")}</Label>
                      <Input
                        id="opposingParty"
                        value={caseData.opposingParty}
                        onChange={(e) =>
                          setCaseData({ ...caseData, opposingParty: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="opposingPartyCapacity">{t("opposingPartyCapacity")}</Label>
                      <Input
                        id="opposingPartyCapacity"
                        value={caseData.opposingPartyCapacity}
                        onChange={(e) =>
                          setCaseData({ ...caseData, opposingPartyCapacity: e.target.value })
                        }
                        placeholder={t("opposingPartyCapacityPlaceholder")}
                      />
                    </div>
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="opposingPartyPhone">{t("opposingPartyPhone")}</Label>
                      <Input
                        id="opposingPartyPhone"
                        type="tel"
                        value={caseData.opposingPartyPhone}
                        onChange={(e) =>
                          setCaseData({ ...caseData, opposingPartyPhone: e.target.value })
                        }
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="opposingPartyEmail">{t("opposingPartyEmail")}</Label>
                      <Input
                        id="opposingPartyEmail"
                        type="email"
                        value={caseData.opposingPartyEmail}
                        onChange={(e) =>
                          setCaseData({ ...caseData, opposingPartyEmail: e.target.value })
                        }
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="opposingPartyAddress">{t("opposingPartyAddress")}</Label>
                    <Textarea
                      id="opposingPartyAddress"
                      value={caseData.opposingPartyAddress}
                      onChange={(e) =>
                        setCaseData({ ...caseData, opposingPartyAddress: e.target.value })
                      }
                      rows={2}
                    />
                  </div>
                </div>

                {/* Power of Attorney */}
                <div className="space-y-4 pt-4 border-t">
                  <h4 className="font-semibold text-sm">{t("powerOfAttorney")}</h4>
                  <div className="space-y-2">
                    <Label htmlFor="poaExpiryDate">{t("poaExpiry")}</Label>
                    <Input
                      id="poaExpiryDate"
                      type="date"
                      value={caseData.poaExpiryDate}
                      onChange={(e) =>
                        setCaseData({ ...caseData, poaExpiryDate: e.target.value })
                      }
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("poaReminderNote")}
                    </p>
                  </div>
                </div>

                {/* Additional Opposing Parties */}
                <div className="space-y-4 pt-4 border-t">
                  <AdditionalPartiesForm
                    parties={additionalParties}
                    onChange={setAdditionalParties}
                  />
                </div>
              </>
            ) : (
              <>
                {/* Title */}
                <div className="space-y-2">
                  <Label htmlFor="title">{t("title")} *</Label>
                  <Input
                    id="title"
                    value={formData.title}
                    onChange={(e) =>
                      setFormData({ ...formData, title: e.target.value })
                    }
                    required
                  />
                </div>

                {/* Description */}
                <div className="space-y-2">
                  <Label htmlFor="description">{t("description")}</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) =>
                      setFormData({ ...formData, description: e.target.value })
                    }
                    rows={4}
                  />
                </div>
              </>
            )}

            {formData.workType !== "case_work" && (
              <>
                <div className="grid gap-4 md:grid-cols-2">
                  {/* Status */}
                  <div className="space-y-2">
                    <Label htmlFor="status">{t("status")}</Label>
                    <Select
                      value={formData.status}
                      onValueChange={(value: any) =>
                        setFormData({ ...formData, status: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">{t("pending")}</SelectItem>
                        <SelectItem value="in_progress">{t("inProgress")}</SelectItem>
                        <SelectItem value="completed">{t("completed")}</SelectItem>
                        <SelectItem value="cancelled">{t("cancelled")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Due Date */}
                  <div className="space-y-2">
                    <Label htmlFor="dueDate">{t("dueDate")}</Label>
                    <Input
                      id="dueDate"
                      type="date"
                      value={formData.dueDate}
                      onChange={(e) =>
                        setFormData({ ...formData, dueDate: e.target.value })
                      }
                    />
                  </div>
                </div>
              </>
            )}

            {formData.workType !== "case_work" && (
              <div className="grid gap-4 md:grid-cols-3">
              {/* Fee */}
              <div className="space-y-2">
                <Label htmlFor="fee">{t("fee")}</Label>
                <Input
                  id="fee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.fee}
                  onChange={(e) =>
                    setFormData({ ...formData, fee: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>

              {/* Paid Amount */}
              <div className="space-y-2">
                <Label htmlFor="paidAmount">{t("paidAmount")}</Label>
                <Input
                  id="paidAmount"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.paidAmount}
                  onChange={(e) =>
                    setFormData({ ...formData, paidAmount: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>

              {/* Payment Status */}
              <div className="space-y-2">
                <Label htmlFor="paymentStatus">{t("paymentStatus")}</Label>
                <Select
                  value={formData.paymentStatus}
                  onValueChange={(value: any) =>
                    setFormData({ ...formData, paymentStatus: value })
                  }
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
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/general-work")}
          >
            {t("cancel")}
          </Button>
          <Button type="submit" disabled={createWorkMutation.isPending}>
            {createWorkMutation.isPending ? t("saving") : t("save")}
          </Button>
        </div>
      </form>
    </div>
  );
}

