import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Plus, Search, Filter, Briefcase } from "lucide-react";
import { useState } from "react";
import { Link } from "wouter";
import { format } from "date-fns";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { AdditionalPartiesForm } from '@/components/AdditionalPartiesForm';
import { AdditionalClientsForm } from '@/components/AdditionalClientsForm';

export default function Cases() {
  const { t } = useTranslation();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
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

  const { data: cases, isLoading, refetch } = trpc.cases.list.useQuery({
    status: statusFilter === "all" ? undefined : (statusFilter as any),
    limit: 100,
  });

  const { data: clients } = trpc.clients.list.useQuery({
    limit: 1000,
  });

  const createCase = trpc.cases.create.useMutation({
    onSuccess: () => {
      toast.success(t('success'));
      setIsCreateDialogOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const filteredCases = cases?.filter((c) =>
    searchQuery
      ? c.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (c.caseNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
        c.clientName.toLowerCase().includes(searchQuery.toLowerCase())
      : true
  );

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
      caseStage: formData.get("caseStage") as any || "under_preparation",
      customCaseStage: formData.get("customCaseStage") as string || undefined,
      relatedCaseGroupId: (() => {
        const value = formData.get("relatedCaseGroupId") as string;
        if (value === "none" || !value) return undefined;
        if (value === "new") return crypto.randomUUID(); // Generate new group ID
        return value; // Use existing group ID
      })(),

      additionalClients: additionalClients.length > 0 ? additionalClients : undefined,
      additionalParties: additionalParties.length > 0 ? additionalParties : undefined,
    });
  };

  return (
    <div className="space-y-6">
      {/* Premium Card-Style Header */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-gray-800 via-gray-900 to-black p-8 shadow-2xl border border-gray-700">
        {/* Decorative wave pattern overlay */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0" style={{
            backgroundImage: 'repeating-linear-gradient(45deg, transparent, transparent 10px, rgba(255,255,255,0.03) 10px, rgba(255,255,255,0.03) 20px)',
          }}></div>
        </div>
        
        <div className="relative z-10">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-white mb-2">{t('cases')}</h1>
              <p className="text-gray-400 text-lg">
                {t('manageCases')}
              </p>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button size="lg" className="bg-[#4285F4] hover:bg-[#3367D6] text-white shadow-lg hover:shadow-xl transition-all">
                  <Plus className="mr-2 h-5 w-5" />
                  {t('newCase')}
                </Button>
              </DialogTrigger>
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

                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="caseStage">{t('caseStage')} *</Label>
                      <Select name="caseStage" defaultValue="under_preparation" required>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="under_preparation">{t('underPreparation')}</SelectItem>
                          <SelectItem value="first_instance">{t('firstInstance')}</SelectItem>
                          <SelectItem value="appeal">{t('appeal')}</SelectItem>
                          <SelectItem value="execution">{t('execution')}</SelectItem>
                          <SelectItem value="cassation">{t('cassation')}</SelectItem>
                          <SelectItem value="other">{t('other')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="customCaseStage">{t('customStage')}</Label>
                      <Input
                        id="customCaseStage"
                        name="customCaseStage"
                        placeholder={t('specifyCustomStage') || 'Specify custom stage'}
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="relatedCaseGroupId">{t('relatedCasesGroup')}</Label>
                    <Select name="relatedCaseGroupId">
                      <SelectTrigger>
                        <SelectValue placeholder={t('selectRelatedGroup') || 'Select related group (optional)'} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('noRelatedCases') || 'No related cases'}</SelectItem>
                        <SelectItem value="new">{t('createNewGroup') || 'Create new group'}</SelectItem>
                        {cases?.filter(c => c.relatedCaseGroupId).map(c => (
                          <SelectItem key={c.relatedCaseGroupId} value={c.relatedCaseGroupId!}>
                            {t('group')}: {c.relatedCaseGroupId?.substring(0, 8)}... ({cases.filter(cc => cc.relatedCaseGroupId === c.relatedCaseGroupId).length} {t('cases')})
                          </SelectItem>
                        )).filter((item, index, self) => 
                          index === self.findIndex(t => t.key === item.key)
                        )}
                      </SelectContent>
                    </Select>
                    <p className="text-xs text-gray-500">{t('relatedCasesHelp') || 'Link this case to others for automatic stage synchronization'}</p>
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
                  onClick={() => setIsCreateDialogOpen(false)}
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
          </div>

          {/* Search and Filters - Integrated in Card */}
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-gray-400" />
              <Input
                placeholder={t('searchByNumberTitleClient')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 h-12 bg-gray-800/50 border-gray-600 text-white placeholder:text-gray-400 focus:bg-gray-800 focus:border-gray-500 transition-all"
              />
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-full sm:w-[200px] h-12 bg-gray-800/50 border-gray-600 text-white hover:bg-gray-800 focus:border-gray-500 transition-all">
                <Filter className="mr-2 h-4 w-4" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t('allStatus')}</SelectItem>
                <SelectItem value="active">{t('active')}</SelectItem>
                <SelectItem value="pending">{t('pending')}</SelectItem>
                <SelectItem value="closed">{t('closed')}</SelectItem>
                <SelectItem value="archived">{t('archived')}</SelectItem>
                <SelectItem value="appeal">{t('appeal')}</SelectItem>
                <SelectItem value="decided">{t('decided')}</SelectItem>
                <SelectItem value="suspended">{t('suspended')}</SelectItem>
                <SelectItem value="cassation">{t('cassation')}</SelectItem>
                <SelectItem value="canceled">{t('canceled')}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Cases List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      ) : filteredCases && filteredCases.length > 0 ? (
        <div className="border rounded-lg">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b">
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('caseId')}</th>
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('clientName')}</th>
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('caseType')}</th>
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('status')}</th>
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('priority')}</th>
                  <th className="text-start p-4 font-semibold text-gray-700 text-sm">{t('assignedLawyer')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredCases.map((caseItem) => (
                  <tr
                    key={caseItem.id}
                    className={`border-b transition-colors ${
                      caseItem.status === "active" 
                        ? "bg-green-50/50 hover:bg-green-100/50" 
                        : "hover:bg-blue-50/30"
                    }`}
                  >
                    <td className="p-4">
                      <Link href={`/app/cases/${caseItem.id}`}>
                        <span className="font-semibold text-gray-900 hover:text-[#4285F4] cursor-pointer">
                          {caseItem.caseNumber}
                        </span>
                      </Link>
                    </td>
                    <td className="p-4">
                      <span className="text-gray-900">{caseItem.clientName}</span>
                    </td>
                    <td className="p-4">
                      <span className="text-gray-700">
                        {caseItem.caseType === "other" && (caseItem as any).customCaseType 
                          ? (caseItem as any).customCaseType 
                          : t(caseItem.caseType)}
                      </span>
                    </td>
                    <td className="p-4">
                      <Badge
                        variant="outline"
                        className={`${
                          caseItem.status === "active" ? "bg-green-50 text-green-600 border-green-600/30" :
                          caseItem.status === "closed" ? "bg-gray-100 text-gray-600 border-gray-300" :
                          caseItem.status === "decided" ? "bg-red-50 text-red-800 border-red-800/30" :
                          "bg-yellow-50 text-[#FBBC04] border-[#FBBC04]/30"
                        }`}
                      >
                        {t(caseItem.status)}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <Badge
                        variant={
                          caseItem.priority === "urgent"
                            ? "destructive"
                            : caseItem.priority === "high"
                            ? "default"
                            : "secondary"
                        }
                        className={`${
                          caseItem.priority === "urgent" ? "bg-[#EA4335] hover:bg-[#EA4335]/90" :
                          caseItem.priority === "high" ? "bg-[#FBBC04] text-gray-900 hover:bg-[#FBBC04]/90" :
                          "bg-gray-200 text-gray-700 hover:bg-gray-300"
                        }`}
                      >
                        {t(caseItem.priority)}
                      </Badge>
                    </td>
                    <td className="p-4 text-gray-600">
                      {caseItem.assignedTo || t('unassigned')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="text-center py-12 border rounded-lg">
          <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
          <h3 className="text-lg font-semibold mb-2">{t('noCases')}</h3>
          <p className="text-muted-foreground mb-4">
            {searchQuery || statusFilter !== "all"
              ? t('adjustFilters')
              : t('noCasesMessage')}
          </p>
          {!searchQuery && statusFilter === "all" && (
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              {t('createFirstCase')}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

