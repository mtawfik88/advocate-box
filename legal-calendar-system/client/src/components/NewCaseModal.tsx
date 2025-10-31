import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { currencies } from "@/lib/currencies";
import { useState } from "react";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { AdditionalPartiesForm } from '@/components/AdditionalPartiesForm';
import { AdditionalClientsForm } from '@/components/AdditionalClientsForm';

interface NewCaseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function NewCaseModal({ open, onOpenChange }: NewCaseModalProps) {
  const { t } = useTranslation();
  const [selectedClientId, setSelectedClientId] = useState<string>("");
  const [selectedCaseType, setSelectedCaseType] = useState<string>("");
  const [customCaseType, setCustomCaseType] = useState<string>("");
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

  const { data: clients } = trpc.clients.list.useQuery({
    limit: 1000,
  });

  const utils = trpc.useUtils();

  const createCase = trpc.cases.create.useMutation({
    onSuccess: () => {
      toast.success(t('success'));
      onOpenChange(false);
      utils.cases.list.invalidate();
      // Reset form
      setSelectedClientId("");
      setSelectedCaseType("");
      setCustomCaseType("");
      setAdditionalParties([]);
      setAdditionalClients([]);
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const handleCreateCase = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    if (!selectedClientId) {
      toast.error(t("pleaseSelectClient"));
      return;
    }

    const client = clients?.find((c: any) => c.id === selectedClientId);
    if (!client) {
      toast.error(t("clientNotFound"));
      return;
    }

    createCase.mutate({
      caseNumber: formData.get("caseNumber") as string,
      caseYear: parseInt(formData.get("caseYear") as string),
      title: formData.get("title") as string,
      description: formData.get("description") as string,
      caseType: selectedCaseType as any,
      customCaseType: selectedCaseType === "other" ? customCaseType : undefined,
      claimAmount: formData.get("claimAmount") ? parseFloat(formData.get("claimAmount") as string) : undefined,
      currency: formData.get("currency") as string,
      priority: formData.get("priority") as any,
      clientId: client.id,
      clientName: client.name,
      clientType: client.clientType,
      clientPhone: client.phone ?? undefined,
      clientEmail: client.email ?? undefined,
      clientAddress: client.address ?? undefined,
      clientCapacity: formData.get("clientCapacity") as string || undefined,
      opposingParty: formData.get("opposingParty") as string || undefined,
      opposingPartyCapacity: formData.get("opposingPartyCapacity") as string || undefined,
      opposingPartyPhone: formData.get("opposingPartyPhone") as string || undefined,
      opposingPartyEmail: formData.get("opposingPartyEmail") as string || undefined,
      opposingPartyAddress: formData.get("opposingPartyAddress") as string || undefined,
      court: formData.get("court") as string || undefined,
      filingDate: formData.get("filingDate") ? new Date(formData.get("filingDate") as string) : undefined,

      additionalClients: additionalClients.length > 0 ? additionalClients : undefined,
      additionalParties: additionalParties.length > 0 ? additionalParties : undefined,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        <form onSubmit={handleCreateCase}>
          <DialogHeader>
            <DialogTitle>{t('createNewCase')}</DialogTitle>
            <DialogDescription>
              {t('enterCaseDetails')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-4">
            {/* Basic Case Information */}
            <div className="space-y-4">
              <h3 className="font-semibold text-sm">{t('caseInformation')}</h3>
              {/* Row 1: Case Number, Case Year, Case Type */}
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="caseNumber">{t('caseNumber')}</Label>
                  <Input
                    id="caseNumber"
                    name="caseNumber"
                    placeholder="e.g., 2024-001"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="caseYear">{t('caseYear')}</Label>
                  <Input
                    id="caseYear"
                    name="caseYear"
                    type="number"
                    placeholder="e.g., 2025"
                    min="1900"
                    max="2100"
                    defaultValue={new Date().getFullYear()}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="caseType">{t('caseType')} *</Label>
                  <Select value={selectedCaseType} onValueChange={setSelectedCaseType} required>
                    <SelectTrigger>
                      <SelectValue placeholder={t('selectType')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="civil">{t('civil')}</SelectItem>
                      <SelectItem value="criminal">{t('criminal')}</SelectItem>
                      <SelectItem value="commercial">{t('commercial')}</SelectItem>
                      <SelectItem value="family">{t('family')}</SelectItem>
                      <SelectItem value="labor">{t('labor')}</SelectItem>
                      <SelectItem value="administrative">{t('administrative')}</SelectItem>
                      <SelectItem value="appeal">{t('appeal')}</SelectItem>
                      <SelectItem value="civil_appeal">{t('civil_appeal')}</SelectItem>
                      <SelectItem value="commercial_appeal">{t('commercial_appeal')}</SelectItem>
                      <SelectItem value="criminal_appeal">{t('criminal_appeal')}</SelectItem>
                      <SelectItem value="personal_status_appeal">{t('personal_status_appeal')}</SelectItem>
                      <SelectItem value="labor_appeal">{t('labor_appeal')}</SelectItem>
                      <SelectItem value="administrative_appeal">{t('administrative_appeal')}</SelectItem>
                      <SelectItem value="execution_appeal">{t('execution_appeal')}</SelectItem>
                      <SelectItem value="cassation">{t('cassation')}</SelectItem>
                      <SelectItem value="discrimination_appeal">{t('discrimination_appeal')}</SelectItem>
                      <SelectItem value="civil_cassation">{t('civil_cassation')}</SelectItem>
                      <SelectItem value="commercial_cassation">{t('commercial_cassation')}</SelectItem>
                      <SelectItem value="criminal_cassation">{t('criminal_cassation')}</SelectItem>
                      <SelectItem value="commercial_arbitration">{t('commercial_arbitration')}</SelectItem>
                      <SelectItem value="arbitration_execution">{t('arbitration_execution')}</SelectItem>
                      <SelectItem value="arbitration_annulment">{t('arbitration_annulment')}</SelectItem>
                      <SelectItem value="payment_order">{t('payment_order')}</SelectItem>
                      <SelectItem value="travel_ban">{t('travel_ban')}</SelectItem>
                      <SelectItem value="other">{t('other')}</SelectItem>
                    </SelectContent>
                  </Select>
                  {selectedCaseType === "other" && (
                    <Input
                      id="customCaseType"
                      name="customCaseType"
                      placeholder={t('specifyOtherCaseType') || 'Please specify the case type'}
                      value={customCaseType}
                      onChange={(e) => setCustomCaseType(e.target.value)}
                      required
                    />
                  )}
                  <input type="hidden" name="caseType" value={selectedCaseType === "other" ? customCaseType : selectedCaseType} />
                </div>
              </div>

              {/* Row 2: Claim Amount, Currency */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="claimAmount">{t('claimAmount')}</Label>
                  <Input
                    id="claimAmount"
                    name="claimAmount"
                    type="number"
                    step="0.01"
                    placeholder="e.g., 100000.00"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="currency">{t('currency')}</Label>
                  <Select name="currency" defaultValue="SAR">
                    <SelectTrigger>
                      <SelectValue placeholder="Select currency" />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((currency) => (
                        <SelectItem key={currency.code} value={currency.code}>
                          {currency.code} - {currency.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="title">{t('caseTitle')} *</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder={t('briefDescription')}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t('description')}</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder={t('detailedDescription')}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="priority">{t('priority')}</Label>
                  <Select name="priority" defaultValue="medium">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">{t('low')}</SelectItem>
                      <SelectItem value="medium">{t('medium')}</SelectItem>
                      <SelectItem value="high">{t('high')}</SelectItem>
                      <SelectItem value="urgent">{t('urgent')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="filingDate">{t('filingDate')}</Label>
                  <Input id="filingDate" name="filingDate" type="date" />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="court">{t('court')}</Label>
                <Input
                  id="court"
                  name="court"
                  placeholder={t('nameOfCourt')}
                />
              </div>
            </div>

            {/* Client Information */}
            <div className="space-y-4 pt-4 border-t">
              <h3 className="font-semibold text-sm">{t('clientInformation')}</h3>
              <div className="space-y-2">
                <Label htmlFor="client">{t('selectClient')} *</Label>
                <Select value={selectedClientId} onValueChange={setSelectedClientId} required>
                  <SelectTrigger>
                    <SelectValue placeholder={t('selectClient')} />
                  </SelectTrigger>
                  <SelectContent>
                    {clients?.map((client: any) => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name} - {client.clientNumber}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="clientCapacity">{t('clientCapacity')}</Label>
                <Input
                  id="clientCapacity"
                  name="clientCapacity"
                  placeholder={t('clientCapacityPlaceholder')}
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
              <h3 className="font-semibold text-sm">{t('opposingPartyInformation')}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="opposingParty">{t('opposingPartyName')}</Label>
                  <Input
                    id="opposingParty"
                    name="opposingParty"
                    placeholder={t('nameOfOpposingParty')}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="opposingPartyCapacity">{t('opposingPartyCapacity')}</Label>
                  <Input
                    id="opposingPartyCapacity"
                    name="opposingPartyCapacity"
                    placeholder={t('opposingPartyCapacityPlaceholder')}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="opposingPartyPhone">{t('phone')}</Label>
                  <Input
                    id="opposingPartyPhone"
                    name="opposingPartyPhone"
                    type="tel"
                    placeholder="+971 XX XXX XXXX"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="opposingPartyEmail">{t('email')}</Label>
                  <Input
                    id="opposingPartyEmail"
                    name="opposingPartyEmail"
                    type="email"
                    placeholder="opponent@example.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="opposingPartyAddress">{t('address')}</Label>
                <Textarea
                  id="opposingPartyAddress"
                  name="opposingPartyAddress"
                  placeholder={t('addressOfOpposingParty')}
                  rows={2}
                />
              </div>
            </div>

            {/* Additional Opposing Parties */}
            <div className="space-y-4 pt-4 border-t">
              <AdditionalPartiesForm
                parties={additionalParties}
                onChange={setAdditionalParties}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
            >
              {t('cancel')}
            </Button>
            <Button type="submit" disabled={createCase.isPending}>
              {createCase.isPending ? t('creating') : t('createCase')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

