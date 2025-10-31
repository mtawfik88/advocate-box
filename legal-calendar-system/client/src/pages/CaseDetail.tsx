import { useParams, useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
// Tabs removed - using custom accordion instead
import { CaseDetailAccordion } from "@/components/CaseDetailAccordion";
import { DeadlineAlertBanner } from "@/components/DeadlineAlertBanner";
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
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { currencies } from "@/lib/currencies";
import { ArrowLeft, Calendar, FileText, History, MessageSquare, Plus, Edit, Upload, AlertCircle, Download, Bell, Trash2, Link2, Users, ChevronDown, DollarSign, TrendingUp, TrendingDown, Handshake, Wallet, AlertTriangle } from "lucide-react";
import { format } from "date-fns";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { useTranslation } from 'react-i18next';
import { formatLocalizedDate, translateEventType, translateCaseType, translateStatus, translatePriority, translateClientType } from "@/lib/dateUtils";

export default function CaseDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const [isEventDialogOpen, setIsEventDialogOpen] = useState(false);
  const [isEditEventOpen, setIsEditEventOpen] = useState(false);
  const [editingEvent, setEditingEvent] = useState<any>(null);
  const [isEditCaseInfoOpen, setIsEditCaseInfoOpen] = useState(false);
  const [isEditClientOpen, setIsEditClientOpen] = useState(false);
  const [isEditOpponentOpen, setIsEditOpponentOpen] = useState(false);
  const [isEditFinancialOpen, setIsEditFinancialOpen] = useState(false);
  const [isEditPOAOpen, setIsEditPOAOpen] = useState(false);
  const [isUploadingPOA, setIsUploadingPOA] = useState(false);
  const [isUploadingTradeLicense, setIsUploadingTradeLicense] = useState(false);
  const [isAddUpdateOpen, setIsAddUpdateOpen] = useState(false);
  const [isEditUpdateOpen, setIsEditUpdateOpen] = useState(false);
  const [editingUpdate, setEditingUpdate] = useState<any>(null);
  const [selectedUpdateType, setSelectedUpdateType] = useState<string>("");
  const [isAddExpenseOpen, setIsAddExpenseOpen] = useState(false);
  const [isEditExpenseOpen, setIsEditExpenseOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<any>(null);
  const [isExpensesOpen, setIsExpensesOpen] = useState(false);
  const [isCollectionsOpen, setIsCollectionsOpen] = useState(false);
  const [isRelatedCasesOpen, setIsRelatedCasesOpen] = useState(false);
  const [isLinkCaseDialogOpen, setIsLinkCaseDialogOpen] = useState(false);
  const [expenseReceiptFile, setExpenseReceiptFile] = useState<File | null>(null);
  const [uploadingReceipt, setUploadingReceipt] = useState(false);
  const [documentViewerOpen, setDocumentViewerOpen] = useState(false);
  const [viewingDocumentUrl, setViewingDocumentUrl] = useState<string | null>(null);
  const [viewingDocumentBase64, setViewingDocumentBase64] = useState<string | null>(null);
  const [loadingDocument, setLoadingDocument] = useState(false);
  const [selectedExpenseType, setSelectedExpenseType] = useState<string>("");
  const [editSelectedExpenseType, setEditSelectedExpenseType] = useState<string>("");
  
  const poaFileInputRef = useRef<HTMLInputElement>(null);
  const tradeLicenseFileInputRef = useRef<HTMLInputElement>(null);
  const expenseReceiptInputRef = useRef<HTMLInputElement>(null);

  const { data: caseData, isLoading, refetch } = trpc.cases.get.useQuery({ id: id! });
  const { data: allCases } = trpc.cases.list.useQuery({});
  const { data: history } = trpc.cases.history.useQuery({ caseId: id! });
  const { data: events, refetch: refetchEvents } = trpc.events.list.useQuery({ caseId: id, limit: 50 });
  const { data: notes } = trpc.notes.list.useQuery({ caseId: id!, limit: 50 });
  const { data: documents, refetch: refetchDocuments } = trpc.documents.list.useQuery({ caseId: id!, limit: 50 });
  // Fetch client documents to show expiry alerts
  const { data: clientDocuments } = trpc.clients.documents.useQuery(
    { clientId: caseData?.clientId! },
    { enabled: !!caseData?.clientId }
  );
  const { data: caseUpdates, refetch: refetchUpdates } = trpc.caseUpdates.list.useQuery({ caseId: id!, limit: 100 });
  const { data: relatedCases, refetch: refetchRelatedCases } = trpc.cases.relatedCases.useQuery({ caseId: id! });
  const { data: expenses, refetch: refetchExpenses } = trpc.expenses.list.useQuery({ caseId: id! });
  const { data: totalExpenses } = trpc.expenses.getTotal.useQuery({ caseId: id! });
  const { data: relatedCasesTotalExpenses } = trpc.expenses.getRelatedTotal.useQuery({
    caseIds: relatedCases?.map(rc => rc.id) || []
  }, {
    enabled: !!relatedCases && relatedCases.length > 0
  });
  
  const [isCreateLinkedCaseOpen, setIsCreateLinkedCaseOpen] = useState(false);
  const [isAddDocumentOpen, setIsAddDocumentOpen] = useState(false);
  const [selectedDocumentType, setSelectedDocumentType] = useState<string>("");
  const [isEditDocumentOpen, setIsEditDocumentOpen] = useState(false);
  const [editingDocument, setEditingDocument] = useState<any>(null);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [additionalParties, setAdditionalParties] = useState<Array<{name: string, role: string}>>([]);
  const [openAccordions, setOpenAccordions] = useState<string[]>(['events']); // Track which accordion sections are open
  
  const toggleAccordion = (section: string) => {
    setOpenAccordions(prev => 
      prev.includes(section) 
        ? prev.filter(s => s !== section) 
        : [...prev, section]
    );
  };

  const updateCase = trpc.cases.update.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      setIsEditCaseInfoOpen(false);
      setIsEditClientOpen(false);
      setIsEditOpponentOpen(false);
      setIsEditFinancialOpen(false);
      setIsEditPOAOpen(false);
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update case: ${error.message}`);
    },
  });

  const createEvent = trpc.events.create.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      setIsEventDialogOpen(false);
      refetchEvents();
    },
    onError: (error) => {
      toast.error(`Failed to schedule event: ${error.message}`);
    },
  });

  const updateEvent = trpc.events.update.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      setIsEditEventOpen(false);
      setEditingEvent(null);
      refetchEvents();
    },
    onError: (error) => {
      toast.error(`Failed to update event: ${error.message}`);
    },
  });

  const createDocument = trpc.documents.create.useMutation({
    onSuccess: (data) => {
      toast.success("Document uploaded successfully");
      refetchDocuments();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to upload document: ${error.message}`);
    },
  });

  const updateDocument = trpc.documents.update.useMutation({
    onSuccess: () => {
      toast.success(t("documentUpdated"));
      setIsEditDocumentOpen(false);
      setEditingDocument(null);
      refetchDocuments();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update document: ${error.message}`);
    },
  });

  const deleteDocument = trpc.documents.delete.useMutation({
    onSuccess: () => {
      toast.success(t("documentDeleted"));
      refetchDocuments();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to delete document: ${error.message}`);
    },
  });

  const createUpdate = trpc.caseUpdates.create.useMutation({
    onSuccess: () => {
      toast.success("Case update added successfully");
      setIsAddUpdateOpen(false);
      refetchUpdates();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to add update: ${error.message}`);
    },
  });

  const updateCaseUpdate = trpc.caseUpdates.update.useMutation({
    onSuccess: () => {
      toast.success("Update modified successfully");
      setIsEditUpdateOpen(false);
      refetchUpdates();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to update: ${error.message}`);
    },
  });

  const deleteCaseUpdate = trpc.caseUpdates.delete.useMutation({
    onSuccess: () => {
      toast.success("Update deleted successfully");
      refetchUpdates();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to delete update: ${error.message}`);
    },
  });

  const deleteEvent = trpc.events.delete.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      refetchEvents();
      refetch();
    },
    onError: (error) => {
      toast.error(`Failed to delete event: ${error.message}`);
    },
  });

  const linkCases = trpc.cases.linkCases.useMutation({
    onSuccess: () => {
      toast.success(t("casesLinkedSuccessfully"));
      setIsLinkCaseDialogOpen(false);
      refetch();
      refetchRelatedCases();
    },
    onError: (error) => {
      toast.error(`Failed to link cases: ${error.message}`);
    },
  });

  const createExpense = trpc.expenses.create.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      setIsAddExpenseOpen(false);
      setExpenseReceiptFile(null);
      if (expenseReceiptInputRef.current) {
        expenseReceiptInputRef.current.value = '';
      }
      refetchExpenses();
    },
    onError: (error) => {
      toast.error(`Failed to create expense: ${error.message}`);
    },
  });

  const updateExpense = trpc.expenses.update.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      setIsEditExpenseOpen(false);
      refetchExpenses();
    },
    onError: (error) => {
      toast.error(`Failed to update expense: ${error.message}`);
    },
  });

  const deleteExpense = trpc.expenses.delete.useMutation({
    onSuccess: () => {
      toast.success(t("success"));
      refetchExpenses();
    },
    onError: (error) => {
      toast.error(`Failed to delete expense: ${error.message}`);
    },
  });

  const createLinkedCase = trpc.cases.createLinked.useMutation({
    onSuccess: (result) => {
      toast.success("Linked case created successfully");
      setIsCreateLinkedCaseOpen(false);
      setAdditionalParties([]);
      refetchRelatedCases();
      refetch();
      // Navigate to the new case
      setLocation(`/app/cases/${result.id}`);
    },
    onError: (error) => {
      toast.error(`Failed to create linked case: ${error.message}`);
    },
  });

  const handleFileUpload = async (file: File, documentType: "poa" | "trade_license") => {
    if (documentType === "poa") {
      setIsUploadingPOA(true);
    } else {
      setIsUploadingTradeLicense(true);
    }

    try {
      // Create FormData for file upload
      const formData = new FormData();
      formData.append("file", file);

      // Upload to server (this would typically go to your S3 endpoint)
      // For now, we'll simulate with a placeholder URL
      const storageKey = `cases/${id}/documents/${Date.now()}-${file.name}`;
      const storageUrl = `https://storage.example.com/${storageKey}`;

      // Create document metadata
      createDocument.mutate({
        caseId: id!,
        title: file.name,
        fileSize: file.size,
        mimeType: file.type,
        fileUrl: storageUrl,
        documentType,
      });
    } catch (error) {
      toast.error(t("error"));
    } finally {
      if (documentType === "poa") {
        setIsUploadingPOA(false);
      } else {
        setIsUploadingTradeLicense(false);
      }
    }
  };

  const handleUpdateCaseInfo = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateCase.mutate({
      id: id!,
      title: formData.get("title") as string || undefined,
      description: formData.get("description") as string || undefined,
      caseYear: formData.get("caseYear") ? parseInt(formData.get("caseYear") as string) : undefined,
      court: formData.get("court") as string || undefined,
      judge: formData.get("judge") as string || undefined,
      filingDate: formData.get("filingDate") ? new Date(formData.get("filingDate") as string) : undefined,
      status: formData.get("status") as any || undefined,
      priority: formData.get("priority") as any || undefined,
      caseStage: formData.get("caseStage") as any || undefined,
      customCaseStage: formData.get("customCaseStage") as string || undefined,
      relatedCaseGroupId: (() => {
        const value = formData.get("relatedCaseGroupId") as string;
        if (value === "none" || !value) return undefined;
        if (value === "new") return crypto.randomUUID(); // Generate new group ID
        return value; // Use existing group ID
      })(),
    });
  };

  const handleUpdateClient = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateCase.mutate({
      id: id!,
      clientName: formData.get("clientName") as string || undefined,
      clientType: formData.get("clientType") as any || undefined,
      clientPhone: formData.get("clientPhone") as string || undefined,
      clientEmail: formData.get("clientEmail") as string || undefined,
      clientAddress: formData.get("clientAddress") as string || undefined,
    });
  };

  const handleUpdateOpponent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateCase.mutate({
      id: id!,
      opposingParty: formData.get("opposingParty") as string || undefined,
      opposingPartyPhone: formData.get("opposingPartyPhone") as string || undefined,
      opposingPartyEmail: formData.get("opposingPartyEmail") as string || undefined,
      opposingPartyAddress: formData.get("opposingPartyAddress") as string || undefined,
    });
  };

  const handleUpdateFinancial = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateCase.mutate({
      id: id!,
      claimAmount: formData.get("claimAmount") ? parseFloat(formData.get("claimAmount") as string) : undefined,
      currency: formData.get("currency") as string || undefined,
      collectedAmount: formData.get("collectedAmount") ? parseFloat(formData.get("collectedAmount") as string) : undefined,
    });
  };

  const handleUpdatePOA = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    updateCase.mutate({
      id: id!,
      poaExpiryDate: formData.get("poaExpiryDate") ? new Date(formData.get("poaExpiryDate") as string) : undefined,
    });
  };

  const handleCreateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const startDate = formData.get("startDate") as string;
    const startTime = formData.get("startTime") as string;
    const startDateTime = new Date(`${startDate}T${startTime}`);

    const endDate = formData.get("endDate") as string;
    const endTime = formData.get("endTime") as string;
    const endDateTime = endDate && endTime ? new Date(`${endDate}T${endTime}`) : undefined;

    createEvent.mutate({
      caseId: caseData?.id,
      title: formData.get("title") as string,
      description: formData.get("description") as string || undefined,
      eventType: formData.get("eventType") as any,
      startTime: startDateTime,
      endTime: endDateTime,
      location: formData.get("location") as string || undefined,
      reminderMinutes: parseInt(formData.get("reminderMinutes") as string) || 60,
    });
  };

  const handleUpdateEvent = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);

    const startDate = formData.get("startDate") as string;
    const startTime = formData.get("startTime") as string;
    const startDateTime = startDate && startTime ? new Date(`${startDate}T${startTime}`) : undefined;

    const endDate = formData.get("endDate") as string;
    const endTime = formData.get("endTime") as string;
    const endDateTime = endDate && endTime ? new Date(`${endDate}T${endTime}`) : undefined;

    updateEvent.mutate({
      id: editingEvent.id,
      title: formData.get("title") as string || undefined,
      description: formData.get("description") as string || undefined,
      eventType: formData.get("eventType") as any || undefined,
      startTime: startDateTime,
      endTime: endDateTime,
      location: formData.get("location") as string || undefined,
      reminderMinutes: formData.get("reminderMinutes") ? parseInt(formData.get("reminderMinutes") as string) : undefined,
    });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!caseData) {
    return (
      <div className="text-center py-12">
        <h2 className="text-2xl font-bold mb-2">Case Not Found</h2>
        <p className="text-muted-foreground mb-4">The case you're looking for doesn't exist.</p>
        <Button onClick={() => setLocation("/app/cases")}>
          <ArrowLeft className="mr-2 h-4 w-4" />
          {t("backToCases")}
        </Button>
      </div>
    );
  }

  const poaExpiring = caseData.poaExpiryDate && 
    new Date(caseData.poaExpiryDate) <= new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

  const poaDocument = documents?.find(d => d.documentType === "poa");
  const tradeLicenseDocument = documents?.find(d => d.documentType === "trade_license");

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
          <Button 
            variant="ghost" 
            onClick={() => setLocation("/app/cases")} 
            className="mb-6 text-gray-300 hover:text-white hover:bg-gray-800/50 transition-all"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            {t("backToCases")}
          </Button>
          
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-4xl font-bold tracking-tight text-white mb-2">{caseData.title}</h1>
              <p className="text-gray-400 text-lg">Case #{caseData.caseNumber}</p>
            </div>
            <div className="flex gap-2">
              <Badge
                variant={
                  caseData.priority === "urgent"
                    ? "destructive"
                    : caseData.priority === "high"
                    ? "default"
                    : "secondary"
                }
                className="capitalize text-sm px-3 py-1"
              >
                {translatePriority(caseData.priority)}
              </Badge>
              <Badge 
                variant="outline" 
                className={`capitalize text-sm px-3 py-1 ${
                  caseData.status === "active" 
                    ? "bg-green-50 text-green-600 border-green-600/30" 
                    : caseData.status === "closed" 
                    ? "bg-gray-100 text-gray-600 border-gray-300" 
                    : caseData.status === "decided"
                    ? "bg-red-50 text-red-800 border-red-800/30"
                    : "border-gray-500 text-gray-300"
                }`}
              >
                {translateStatus(caseData.status)}
              </Badge>
            </div>
          </div>
          
          {/* POA Expiry Warning - Vibrant Green Card Style */}
          {poaExpiring && (
            <div className="mt-6 relative overflow-hidden rounded-xl bg-gradient-to-br from-lime-500 via-green-600 to-green-700 p-6 shadow-xl">
              {/* Concentric wave pattern overlay */}
              <div className="absolute inset-0 opacity-20">
                <div className="absolute inset-0" style={{
                  backgroundImage: `
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 10%, rgba(255,255,255,0.1) 10%, rgba(255,255,255,0.1) 10.5%, transparent 10.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 15%, rgba(255,255,255,0.1) 15%, rgba(255,255,255,0.1) 15.5%, transparent 15.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 20%, rgba(255,255,255,0.1) 20%, rgba(255,255,255,0.1) 20.5%, transparent 20.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 25%, rgba(255,255,255,0.1) 25%, rgba(255,255,255,0.1) 25.5%, transparent 25.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 30%, rgba(255,255,255,0.1) 30%, rgba(255,255,255,0.1) 30.5%, transparent 30.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 35%, rgba(255,255,255,0.1) 35%, rgba(255,255,255,0.1) 35.5%, transparent 35.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 40%, rgba(255,255,255,0.1) 40%, rgba(255,255,255,0.1) 40.5%, transparent 40.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 50%, rgba(255,255,255,0.08) 50%, rgba(255,255,255,0.08) 50.5%, transparent 50.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 60%, rgba(255,255,255,0.06) 60%, rgba(255,255,255,0.06) 60.5%, transparent 60.5%),
                    radial-gradient(circle at 30% 50%, transparent 0%, transparent 70%, rgba(255,255,255,0.04) 70%, rgba(255,255,255,0.04) 70.5%, transparent 70.5%)
                  `,
                }}></div>
              </div>
              
              <div className="relative z-10 flex items-start gap-4">
                <div className="flex-shrink-0 w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center shadow-lg">
                  <AlertCircle className="h-7 w-7 text-white" />
                </div>
                <div className="flex-1">
                  <p className="font-bold text-white text-xl mb-2">{t("poaExpiringSoon")}</p>
                  <p className="text-white text-base">
                    {t("poaExpiresOn")} {formatLocalizedDate(new Date(caseData.poaExpiryDate!), 'full')}. {t("pleaseRenewPoa")}
                  </p>
                </div>
              </div>
            </div>
          )}
          
          {/* Deadline Alert Banner - Inside Blue Header */}
          <div className="mt-6">
            <DeadlineAlertBanner 
              caseData={{
                poaExpiryDate: caseData.poaExpiryDate,
                nextHearingDate: caseData.nextHearingDate,
                filingDate: caseData.filingDate
              }}
              upcomingDeadlines={events?.filter(e => e.eventType === 'deadline' && new Date(e.startTime) > new Date())}
              documents={
                // Only client documents have expiry dates (National ID, Passport, Trade License, etc.)
                // Case documents don't have expiryDate field in schema
                (clientDocuments || []).map(d => ({ ...d, isClientDocument: true }))
              }
            />
          </div>
        </div>
      </div>

      {/* Case Overview */}
      <div className="grid gap-6 md:grid-cols-2">
        {/* Case Information Card */}
        <Card style={{ backgroundColor: '#bce1c7' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>{t("caseInformation")}</CardTitle>
            <Dialog open={isEditCaseInfoOpen} onOpenChange={setIsEditCaseInfoOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  {t("edit")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleUpdateCaseInfo}>
                  <DialogHeader>
                    <DialogTitle>Edit Case Information</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="title">Case Subject</Label>
                      <Input
                        id="title"
                        name="title"
                        defaultValue={caseData.title}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="description">Description</Label>
                      <Textarea
                        id="description"
                        name="description"
                        defaultValue={caseData.description || ""}
                        rows={3}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="caseYear">{t("caseYear")}</Label>
                      <Input
                        id="caseYear"
                        name="caseYear"
                        type="number"
                        min="1900"
                        max="2100"
                        defaultValue={caseData.caseYear}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="status">Status</Label>
                        <Select name="status" defaultValue={caseData.status}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active">Active</SelectItem>
                            <SelectItem value="pending">Pending</SelectItem>
                            <SelectItem value="closed">Closed</SelectItem>
                            <SelectItem value="archived">Archived</SelectItem>
                            <SelectItem value="appeal">Appeal</SelectItem>
                            <SelectItem value="decided">Decided</SelectItem>
                            <SelectItem value="suspended">Suspended</SelectItem>
                            <SelectItem value="cassation">Cassation</SelectItem>
                            <SelectItem value="canceled">Canceled</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="priority">Priority</Label>
                        <Select name="priority" defaultValue={caseData.priority}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="court">{t("court")}</Label>
                      <Input
                        id="court"
                        name="court"
                        defaultValue={caseData.court || ""}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="judge">{t("judge")}</Label>
                      <Input
                        id="judge"
                        name="judge"
                        defaultValue={caseData.judge || ""}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="caseStage">{t("caseStage")}</Label>
                        <Select name="caseStage" defaultValue={(caseData as any).caseStage || "under_preparation"}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="under_preparation">{t("underPreparation")}</SelectItem>
                            <SelectItem value="first_instance">{t("firstInstance")}</SelectItem>
                            <SelectItem value="appeal">{t("appeal")}</SelectItem>
                            <SelectItem value="execution">{t("execution")}</SelectItem>
                            <SelectItem value="cassation">{t("cassation")}</SelectItem>
                            <SelectItem value="other">{t("other")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="customCaseStage">{t("customStage")}</Label>
                        <Input
                          id="customCaseStage"
                          name="customCaseStage"
                          defaultValue={(caseData as any).customCaseStage || ""}
                          placeholder={t("specifyCustomStage") || "Specify custom stage"}
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="relatedCaseGroupId">{t("relatedCasesGroup")}</Label>
                      <Select name="relatedCaseGroupId" defaultValue={(caseData as any).relatedCaseGroupId || "none"}>
                        <SelectTrigger>
                          <SelectValue placeholder={t("selectRelatedGroup") || "Select related group (optional)"} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t("noRelatedCases") || "No related cases"}</SelectItem>
                          <SelectItem value="new">{t("createNewGroup") || "Create new group"}</SelectItem>
                          {allCases?.filter(c => (c as any).relatedCaseGroupId && c.id !== id).map(c => (
                            <SelectItem key={(c as any).relatedCaseGroupId} value={(c as any).relatedCaseGroupId!}>
                              {t("group")}: {(c as any).relatedCaseGroupId?.substring(0, 8)}... ({allCases.filter(cc => (cc as any).relatedCaseGroupId === (c as any).relatedCaseGroupId).length} {t("cases")})
                            </SelectItem>
                          )).filter((item: any, index: number, self: any[]) => 
                            index === self.findIndex((t: any) => t.key === item.key)
                          )}
                        </SelectContent>
                      </Select>
                      <p className="text-xs text-gray-500">{t("relatedCasesHelp") || "Link this case to others for automatic stage synchronization"}</p>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="filingDate">{t("filingDate")}</Label>
                      <Input
                        id="filingDate"
                        name="filingDate"
                        type="date"
                        defaultValue={
                          caseData.filingDate
                            ? format(new Date(caseData.filingDate), "yyyy-MM-dd")
                            : ""
                        }
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsEditCaseInfoOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateCase.isPending}>
                      {updateCase.isPending ? t("saving") : t("saveChanges")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-6">
              {/* Left Column - Other Information */}
              <div className="space-y-3">
                {/* Case Stage Badge */}
                {(caseData as any).caseStage && (
                  <div>
                    <p className="text-sm text-muted-foreground mb-2">{t("caseStage")}</p>
                    <span
                      className="inline-block px-4 py-2 text-sm font-semibold rounded-lg"
                      style={{
                        backgroundColor:
                          (caseData as any).caseStage === 'under_preparation'
                            ? '#FEF3C7'
                            : (caseData as any).caseStage === 'first_instance'
                            ? '#CFFAFE'
                            : (caseData as any).caseStage === 'appeal'
                            ? '#F3E8FF'
                            : (caseData as any).caseStage === 'execution'
                            ? '#DBEAFE'
                            : (caseData as any).caseStage === 'cassation'
                            ? '#D1FAE5'
                            : '#FED7AA',
                        color:
                          (caseData as any).caseStage === 'under_preparation'
                            ? '#92400E'
                            : (caseData as any).caseStage === 'first_instance'
                            ? '#164E63'
                            : (caseData as any).caseStage === 'appeal'
                            ? '#6B21A8'
                            : (caseData as any).caseStage === 'execution'
                            ? '#1E40AF'
                            : (caseData as any).caseStage === 'cassation'
                            ? '#065F46'
                            : '#9A3412',
                      }}
                    >
                      {(caseData as any).caseStage === 'other' && (caseData as any).customCaseStage
                        ? (caseData as any).customCaseStage
                        : t(
                            (caseData as any).caseStage === 'under_preparation'
                              ? 'underPreparation'
                              : (caseData as any).caseStage === 'first_instance'
                              ? 'firstInstance'
                              : (caseData as any).caseStage
                          )}
                    </span>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">{t("caseType")}</p>
                  <p className="font-medium capitalize">
                    {caseData.caseType === "other" && (caseData as any).customCaseType 
                      ? (caseData as any).customCaseType 
                      : translateCaseType(caseData.caseType)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t("caseNumber")}</p>
                  <p className="font-medium">{caseData.caseNumber || t("notSet")}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">{t("caseYear")}</p>
                  <p className="font-medium">{caseData.caseYear}</p>
                </div>
                {caseData.court && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("court")}</p>
                    <p className="font-medium">{caseData.court}</p>
                  </div>
                )}
                {caseData.judge && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("judge")}</p>
                    <p className="font-medium">{caseData.judge}</p>
                  </div>
                )}
              </div>
              
              {/* Right Column - All Dates */}
              <div className="space-y-3">
                <div>
                  <p className="text-sm text-muted-foreground">{t("filingDate")}</p>
                  <p className="font-medium text-green-600">
                    {caseData.filingDate ? formatLocalizedDate(new Date(caseData.filingDate), 'full') : t("notSet")}
                  </p>
                </div>
                {(caseData as any).nextHearingDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {new Date((caseData as any).nextHearingDate) < new Date() ? t("lastHearingDate") : t("nextHearingDate")}
                    </p>
                    <p className="font-medium text-blue-800">
                      {formatLocalizedDate(new Date((caseData as any).nextHearingDate), 'full')}
                    </p>
                  </div>
                )}
                {(caseData as any).lastHearingDate && !(caseData as any).nextHearingDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("lastHearingDate")}</p>
                    <p className="font-medium text-blue-800">
                      {formatLocalizedDate(new Date((caseData as any).lastHearingDate), 'full')}
                    </p>
                  </div>
                )}
                {(caseData as any).judgmentDate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Judgment Date</p>
                    <p className="font-medium text-red-800">
                      {formatLocalizedDate(new Date((caseData as any).judgmentDate), 'full')}
                    </p>
                  </div>
                )}
              </div>
            </div>
            {caseData.description && (
              <div>
                <p className="text-sm text-muted-foreground">Description</p>
                <p className="text-sm">{caseData.description}</p>
              </div>
            )}

          </CardContent>
        </Card>

        {/* Client Information Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>{t("clientInformation")}</CardTitle>
            <Dialog open={isEditClientOpen} onOpenChange={setIsEditClientOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  {t("edit")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleUpdateClient}>
                  <DialogHeader>
                    <DialogTitle>Edit Client Information</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="clientName">Client Name</Label>
                      <Input
                        id="clientName"
                        name="clientName"
                        defaultValue={caseData.clientName}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clientType">Client Type</Label>
                      <Select name="clientType" defaultValue={caseData.clientType || "individual"}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">Individual</SelectItem>
                          <SelectItem value="company">Company</SelectItem>
                          <SelectItem value="government">Government</SelectItem>
                          <SelectItem value="organization">Organization</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="clientPhone">{t("phone")}</Label>
                        <Input
                          id="clientPhone"
                          name="clientPhone"
                          defaultValue={caseData.clientPhone || ""}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="clientEmail">{t("email")}</Label>
                        <Input
                          id="clientEmail"
                          name="clientEmail"
                          type="email"
                          defaultValue={caseData.clientEmail || ""}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="clientAddress">{t("address")}</Label>
                      <Textarea
                        id="clientAddress"
                        name="clientAddress"
                        defaultValue={caseData.clientAddress || ""}
                        rows={2}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsEditClientOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateCase.isPending}>
                      {updateCase.isPending ? t("saving") : t("saveChanges")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <p className="text-sm text-muted-foreground">{t("name")}</p>
              <p className="font-medium">{caseData.clientName}</p>
            </div>
            {caseData.clientType && (
              <div>
                <p className="text-sm text-muted-foreground">{t("type")}</p>
                <p className="font-medium capitalize">{translateClientType(caseData.clientType)}</p>
              </div>
            )}
            {caseData.clientEmail && (
              <div>
                <p className="text-sm text-muted-foreground">{t("email")}</p>
                <p className="font-medium">{caseData.clientEmail}</p>
              </div>
            )}
            {caseData.clientPhone && (
              <div>
                <p className="text-sm text-muted-foreground">{t("phone")}</p>
                <p className="font-medium">{caseData.clientPhone}</p>
              </div>
            )}
            {caseData.clientAddress && (
              <div>
                <p className="text-sm text-muted-foreground">{t("address")}</p>
                <p className="text-sm">{caseData.clientAddress}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Opposing Party Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle>{t("opposingPartyDetails")}</CardTitle>
            <Dialog open={isEditOpponentOpen} onOpenChange={setIsEditOpponentOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm">
                  <Edit className="h-4 w-4 mr-2" />
                  {t("edit")}
                </Button>
              </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleUpdateOpponent}>
                  <DialogHeader>
                    <DialogTitle>Edit Opposing Party</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2">
                      <Label htmlFor="opposingParty">{t("name")}</Label>
                      <Input
                        id="opposingParty"
                        name="opposingParty"
                        defaultValue={caseData.opposingParty || ""}
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="opposingPartyPhone">{t("phone")}</Label>
                        <Input
                          id="opposingPartyPhone"
                          name="opposingPartyPhone"
                          defaultValue={caseData.opposingPartyPhone || ""}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="opposingPartyEmail">{t("email")}</Label>
                        <Input
                          id="opposingPartyEmail"
                          name="opposingPartyEmail"
                          type="email"
                          defaultValue={caseData.opposingPartyEmail || ""}
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="opposingPartyAddress">{t("address")}</Label>
                      <Textarea
                        id="opposingPartyAddress"
                        name="opposingPartyAddress"
                        defaultValue={caseData.opposingPartyAddress || ""}
                        rows={2}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsEditOpponentOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateCase.isPending}>
                      {updateCase.isPending ? t("saving") : t("saveChanges")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
          </CardHeader>
          <CardContent className="space-y-3">
            {caseData.opposingParty ? (
              <>
                <div>
                  <p className="text-sm text-muted-foreground">{t("name")}</p>
                  <p className="font-medium">{caseData.opposingParty}</p>
                </div>
                {caseData.opposingPartyEmail && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("email")}</p>
                    <p className="font-medium">{caseData.opposingPartyEmail}</p>
                  </div>
                )}
                {caseData.opposingPartyPhone && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("phone")}</p>
                    <p className="font-medium">{caseData.opposingPartyPhone}</p>
                  </div>
                )}
                {caseData.opposingPartyAddress && (
                  <div>
                    <p className="text-sm text-muted-foreground">{t("address")}</p>
                    <p className="text-sm">{caseData.opposingPartyAddress}</p>
                  </div>
                )}
              </>
            ) : (
              <p className="text-sm text-muted-foreground">No opposing party information</p>
            )}
          </CardContent>
        </Card>

        {/* Financial Information Card */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
            <CardTitle className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-slate-600" />
              {t("financialInformation")}
            </CardTitle>
            {isCollectionsOpen && (
              <Dialog open={isEditFinancialOpen} onOpenChange={setIsEditFinancialOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Edit className="h-4 w-4 mr-2" />
                    {t("edit")}
                  </Button>
                </DialogTrigger>
              <DialogContent>
                <form onSubmit={handleUpdateFinancial}>
                  <DialogHeader>
                    <DialogTitle>{t("editFinancialInformation")}</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="claimAmount">{t("claimAmount")}</Label>
                        <Input
                          id="claimAmount"
                          name="claimAmount"
                          type="number"
                          step="0.01"
                          defaultValue={caseData.claimAmount || ""}
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="currency">{t("currency")}</Label>
                        <Select name="currency" defaultValue={caseData.currency || "SAR"}>
                          <SelectTrigger>
                            <SelectValue />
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
                      <Label htmlFor="collectedAmount">{t("collectedAmount")}</Label>
                      <Input
                        id="collectedAmount"
                        name="collectedAmount"
                        type="number"
                        step="0.01"
                        defaultValue={caseData.collectedAmount || "0"}
                      />
                    </div>
                  </div>
                  <DialogFooter>
                    <Button type="button" variant="outline" onClick={() => setIsEditFinancialOpen(false)}>
                      Cancel
                    </Button>
                    <Button type="submit" disabled={updateCase.isPending}>
                      {updateCase.isPending ? t("saving") : t("saveChanges")}
                    </Button>
                  </DialogFooter>
                </form>
              </DialogContent>
            </Dialog>
            )}
          </CardHeader>
          <CardContent className="space-y-4">
            {caseData.claimAmount ? (
              <Collapsible open={isCollectionsOpen} onOpenChange={setIsCollectionsOpen}>
                {/* Collections Label */}
                <CollapsibleTrigger className="flex items-center justify-between w-full mb-2 hover:opacity-70 transition-opacity">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {t("collections")}
                  </h3>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isCollectionsOpen ? 'rotate-180' : ''}`} />
                </CollapsibleTrigger>

                <CollapsibleContent className="space-y-4 mt-2">

                {/* Claim Amount - Trust */}
                <div className="flex items-center justify-between p-4 bg-slate-600 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-3 rounded-full">
                      <Handshake className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-white/80">{t("claimAmount")}</p>
                      <p className="text-2xl font-bold text-white">
                        {parseFloat(caseData.claimAmount).toLocaleString()} {caseData.currency || 'SAR'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Collected Amount - Paid */}
                <div className="flex items-center justify-between p-4 bg-emerald-500 rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="bg-white/20 p-3 rounded-full">
                      <Wallet className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <p className="text-sm text-white/80">{t("collectedAmount")}</p>
                      <p className="text-2xl font-bold text-white">
                        {parseFloat(caseData.collectedAmount || "0").toLocaleString()} {caseData.currency || 'SAR'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Balance (Auto-calculated) */}
                {(() => {
                  const claim = parseFloat(caseData.claimAmount);
                  const collected = parseFloat(caseData.collectedAmount || "0");
                  const balance = claim - collected;
                  const isFullyCollected = balance === 0;
                  const isExcessCollection = balance < 0;
                  const isPending = balance > 0;
                  
                  return (
                    <div className={`flex items-center justify-between p-4 rounded-lg ${
                      isExcessCollection
                        ? 'bg-purple-500' 
                        : isFullyCollected 
                        ? 'bg-teal-500' 
                        : 'bg-rose-400'
                    }`}>
                      <div className="flex items-center gap-3">
                        <div className="bg-white/20 p-3 rounded-full">
                          {isExcessCollection ? (
                            <TrendingUp className="h-6 w-6 text-white" />
                          ) : isFullyCollected ? (
                            <Handshake className="h-6 w-6 text-white" />
                          ) : (
                            <AlertTriangle className="h-6 w-6 text-white" />
                          )}
                        </div>
                        <div>
                          <p className="text-sm text-white/80">{t("balance")}</p>
                          <p className="text-2xl font-bold text-white">
                            {isExcessCollection ? '+' : ''}{Math.abs(balance).toLocaleString()} {caseData.currency || 'SAR'}
                          </p>
                          {isExcessCollection && (
                            <span className="inline-flex items-center gap-1 mt-2 px-3 py-1 bg-white/30 rounded-full text-xs font-semibold text-white">
                              ↑ Excess Collection
                            </span>
                          )}
                          {isFullyCollected && (
                            <p className="text-xs text-white/90 mt-1">✓ {t("fullyCollected")}</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

                {/* Progress Bar */}
                {(() => {
                  const claim = parseFloat(caseData.claimAmount);
                  const collected = parseFloat(caseData.collectedAmount || "0");
                  const percentage = Math.min((collected / claim) * 100, 100);
                  
                  return (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span className="text-muted-foreground">{t("collectionProgress")}</span>
                        <span className="font-semibold">{percentage.toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-green-500 to-green-600 transition-all duration-500 ease-out"
                          style={{ width: `${percentage}%` }}
                        />
                      </div>
                    </div>
                  );
                })()}
                </CollapsibleContent>
              </Collapsible>
            ) : (
              <p className="text-sm text-muted-foreground">{t("noFinancialInformation")}</p>
            )}

            {/* Expenses Section */}
            {expenses && expenses.length > 0 && (
              <Collapsible open={isExpensesOpen} onOpenChange={setIsExpensesOpen} className="mt-6">
                <CollapsibleTrigger className="flex items-center justify-between w-full mb-2 hover:opacity-70 transition-opacity">
                  <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
                    {t("expenses")}
                  </h3>
                  <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${isExpensesOpen ? 'rotate-180' : ''}`} />
                </CollapsibleTrigger>

                <CollapsibleContent>
                  {/* Expenses List */}
                  <div className="space-y-3">
                  {expenses.map((expense) => (
                    <div key={expense.id} className="p-4 bg-gradient-to-br from-blue-50 to-purple-50 border-l-4 border-purple-500 rounded-lg shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-2">
                            <Badge variant="outline" className="bg-purple-100 text-purple-800 border-purple-300 font-semibold">
                              {expense.customExpenseType || expense.expenseType.replace(/_/g, " ").toUpperCase()}
                            </Badge>
                            <h4 className="text-xl font-bold text-purple-900">
                              {expense.currency} {Number(expense.amount).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </h4>
                          </div>
                          {expense.description && (
                            <p className="text-sm text-gray-700 mb-2 italic">{expense.description}</p>
                          )}
                          <div className="flex items-center gap-4 text-xs">
                            <span className="inline-flex items-center gap-1 text-gray-600">
                              <Calendar className="h-3 w-3" />
                              {formatLocalizedDate(new Date(expense.expenseDate))}
                            </span>
                            {expense.attachmentUrl && (
                              <a
                                href={`/api/file-proxy?url=${encodeURIComponent(expense.attachmentUrl)}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded hover:bg-blue-200 font-medium transition-colors"
                              >
                                <FileText className="h-3 w-3" />
                                View Receipt
                              </a>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                  </div>

                  {/* Total Expenses Summary */}
                  {totalExpenses !== undefined && Number(totalExpenses) > 0 && (
                    <div className="mt-4 p-4 bg-gradient-to-r from-blue-100 to-purple-100 border-2 border-blue-400 rounded-lg shadow-md">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-sm font-bold text-purple-900 uppercase tracking-wide">{t("totalExpensesToDate")}</p>
                          {relatedCases && relatedCases.length > 0 && relatedCasesTotalExpenses !== undefined && Number(relatedCasesTotalExpenses) > 0 && (
                            <p className="text-xs text-purple-700 mt-1 font-medium">
                              {t("totalExpensesPaidInThisCase")}: {caseData.currency || 'AED'} {(Number(totalExpenses) + Number(relatedCasesTotalExpenses)).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                            </p>
                          )}
                        </div>
                        <p className="text-3xl font-bold text-purple-900">
                          {caseData.currency || 'AED'} {Number(totalExpenses).toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}
                        </p>
                      </div>
                    </div>
                  )}
                </CollapsibleContent>
              </Collapsible>
            )}
          </CardContent>
        </Card>


      </div>


      {/* Accordion Sections */}
      <CaseDetailAccordion
        openAccordions={openAccordions}
        toggleAccordion={toggleAccordion}
        events={events || []}
        documents={documents || []}
        notes={notes || []}
        history={history || []}
        caseUpdates={caseUpdates || []}
        relatedCases={relatedCases || []}
        expenses={expenses || []}
        totalExpenses={totalExpenses}
        relatedCasesTotalExpenses={relatedCasesTotalExpenses}
        caseData={caseData}
        onScheduleEvent={() => setIsEventDialogOpen(true)}
        onAddExpense={() => setIsAddExpenseOpen(true)}
        onEditExpense={(expense) => {
          setEditingExpense(expense);
          setIsEditExpenseOpen(true);
        }}
        onDeleteExpense={(id) => deleteExpense.mutate({ id })}
        onViewDocument={(url) => {
          // Open document in new tab using proxy
          const proxiedUrl = `/api/file-proxy?url=${encodeURIComponent(url)}`;
          window.open(proxiedUrl, '_blank');
        }}
        onCreateLinkedCase={() => setIsCreateLinkedCaseOpen(true)}
        onLinkCase={() => setIsLinkCaseDialogOpen(true)}
        onEditEvent={(event) => {
          setEditingEvent(event);
          setIsEditEventOpen(true);
        }}
        onDeleteEvent={(id) => deleteEvent.mutate({ id })}
        onAddUpdate={() => setIsAddUpdateOpen(true)}
        onEditUpdate={(update) => {
          setEditingUpdate(update);
          setIsEditUpdateOpen(true);
        }}
        onDeleteUpdate={(id) => deleteCaseUpdate.mutate({ id })}
        isEventDialogOpen={isEventDialogOpen}
        setIsEventDialogOpen={setIsEventDialogOpen}
        onAddDocument={() => setIsAddDocumentOpen(true)}
        onEditDocument={(doc) => {
          setEditingDocument(doc);
          setIsEditDocumentOpen(true);
        }}
        onDeleteDocument={(id) => {
          if (confirm(t('confirmDeleteDocument'))) {
            deleteDocument.mutate({ id });
          }
        }}
      />

      {/* Schedule Event Dialog */}
      <Dialog open={isEventDialogOpen} onOpenChange={setIsEventDialogOpen}>
        <DialogContent>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              createEvent.mutate({
                caseId: id!,
                title: formData.get("title") as string,
                eventType: formData.get("eventType") as any,
                startTime: new Date(formData.get("startTime") as string),
                endTime: formData.get("endTime") ? new Date(formData.get("endTime") as string) : undefined,
                location: formData.get("location") as string || undefined,
                description: formData.get("description") as string || undefined,
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>Schedule Event</DialogTitle>
              <DialogDescription>
                Add a new hearing, meeting, or deadline to this case
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="title">Event Title *</Label>
                <Input id="title" name="title" required />
              </div>
              <div className="space-y-2">
                <Label htmlFor="eventType">Event Type *</Label>
                <Select name="eventType" required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select event type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hearing">Hearing</SelectItem>
                    <SelectItem value="meeting">Meeting</SelectItem>
                    <SelectItem value="deadline">Deadline</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="startTime">Start Date & Time *</Label>
                  <Input id="startTime" name="startTime" type="datetime-local" required />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="endTime">End Date & Time</Label>
                  <Input id="endTime" name="endTime" type="datetime-local" />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="location">Location</Label>
                <Input id="location" name="location" placeholder="e.g., Courtroom 3" />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">Description</Label>
                <Textarea id="description" name="description" rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEventDialogOpen(false)}>
                Cancel
              </Button>
              <Button type="submit">{t("scheduleEvent")}</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Create Linked Case Dialog */}
      <Dialog open={isCreateLinkedCaseOpen} onOpenChange={setIsCreateLinkedCaseOpen}>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const caseNumberValue = formData.get("caseNumber") as string;
                  const caseYearValue = formData.get("caseYear") as string;
                  
                  createLinkedCase.mutate({
                    parentCaseId: id!,
                    relationshipType: formData.get("relationshipType") as any,
                    caseNumber: caseNumberValue || undefined,
                    caseYear: caseYearValue ? parseInt(caseYearValue) : undefined,
                    title: formData.get("title") as string,
                    description: formData.get("description") as string || undefined,
                    caseType: formData.get("caseType") as any,
                    claimAmount: formData.get("claimAmount") ? parseFloat(formData.get("claimAmount") as string) : undefined,
                    currency: formData.get("currency") as string,
                    priority: formData.get("priority") as any,
                    clientName: formData.get("clientName") as string || undefined,
                    opposingParty: formData.get("opposingParty") as string || undefined,
                    court: formData.get("court") as string || undefined,
                    judge: formData.get("judge") as string || undefined,
                    filingDate: formData.get("filingDate") ? new Date(formData.get("filingDate") as string) : undefined,
                    additionalParties: additionalParties.length > 0 ? JSON.stringify(additionalParties) : undefined,
                  });
                }}
              >
                <DialogHeader>
                  <DialogTitle>Create Linked Case</DialogTitle>
                  <p className="text-sm text-muted-foreground">
                    Create a related case (appeal, execution, etc.) that inherits details from this case
                  </p>
                </DialogHeader>
                <div className="grid gap-4 py-4">
                  {/* Relationship Type */}
                  <div className="space-y-2">
                    <Label htmlFor="relationshipType">Relationship Type *</Label>
                    <Select name="relationshipType" required>
                      <SelectTrigger>
                        <SelectValue placeholder="Select relationship type" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="appeal">Appeal</SelectItem>
                        <SelectItem value="execution">Execution</SelectItem>
                        <SelectItem value="counterclaim">Counterclaim</SelectItem>
                        <SelectItem value="related">Related Case</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Row 1: Case Number, Year, Type */}
                  <div className="grid grid-cols-3 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="caseNumber">Case Number</Label>
                      <Input id="caseNumber" name="caseNumber" placeholder="e.g., 2024-001" />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="caseYear">Case Year</Label>
                      <Input
                        id="caseYear"
                        name="caseYear"
                        type="number"
                        min="1900"
                        max="2100"
                        placeholder="e.g., 2025"
                        defaultValue={new Date().getFullYear()}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="caseType">Case Type *</Label>
                      <Select name="caseType" required defaultValue="appeal">
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="civil">Civil</SelectItem>
                          <SelectItem value="criminal">Criminal</SelectItem>
                          <SelectItem value="commercial">Commercial</SelectItem>
                          <SelectItem value="family">Family</SelectItem>
                          <SelectItem value="labor">Labor</SelectItem>
                          <SelectItem value="administrative">Administrative</SelectItem>
                          <SelectItem value="appeal">Appeal</SelectItem>
                          <SelectItem value="civil_appeal">Civil Appeal</SelectItem>
                          <SelectItem value="commercial_appeal">Commercial Appeal</SelectItem>
                          <SelectItem value="criminal_appeal">Criminal Appeal</SelectItem>
                          <SelectItem value="personal_status_appeal">Personal Status Appeal</SelectItem>
                          <SelectItem value="labor_appeal">Labor Appeal</SelectItem>
                          <SelectItem value="administrative_appeal">Administrative Appeal</SelectItem>
                          <SelectItem value="execution_appeal">Execution Appeal</SelectItem>
                          <SelectItem value="cassation">Cassation</SelectItem>
                          <SelectItem value="discrimination_appeal">Discrimination Appeal</SelectItem>
                          <SelectItem value="civil_cassation">Civil Cassation</SelectItem>
                          <SelectItem value="commercial_cassation">Commercial Cassation</SelectItem>
                          <SelectItem value="criminal_cassation">Criminal Cassation</SelectItem>
                          <SelectItem value="commercial_arbitration">Commercial Arbitration</SelectItem>
                          <SelectItem value="arbitration_execution">Arbitration Execution</SelectItem>
                          <SelectItem value="arbitration_annulment">Arbitration Annulment</SelectItem>
                          <SelectItem value="payment_order">Payment Order</SelectItem>
                          <SelectItem value="travel_ban">Travel Ban</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 2: Claim Amount, Currency */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="claimAmount">Claim Amount</Label>
                      <Input
                        id="claimAmount"
                        name="claimAmount"
                        type="number"
                        step="0.01"
                        placeholder="e.g., 100000.00"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="currency">Currency</Label>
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

                  {/* Case Subject */}
                  <div className="space-y-2">
                    <Label htmlFor="title">Case Subject *</Label>
                    <Input
                      id="title"
                      name="title"
                      placeholder="Brief summary of the case"
                      required
                    />
                  </div>

                  {/* Description */}
                  <div className="space-y-2">
                    <Label htmlFor="description">Description</Label>
                    <Textarea
                      id="description"
                      name="description"
                      placeholder="Detailed description of the case"
                      rows={3}
                    />
                  </div>

                  {/* Priority */}
                  <div className="space-y-2">
                    <Label htmlFor="priority">Priority</Label>
                    <Select name="priority" defaultValue="medium">
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="low">Low</SelectItem>
                        <SelectItem value="medium">Medium</SelectItem>
                        <SelectItem value="high">High</SelectItem>
                        <SelectItem value="urgent">Urgent</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Inherited Party Information */}
                  <div className="p-3 bg-muted rounded-lg space-y-2">
                    <p className="text-sm font-medium">Inherited from Parent Case:</p>
                    <p className="text-sm text-muted-foreground">Client: {caseData?.clientName}</p>
                    <p className="text-sm text-muted-foreground">Opponent: {caseData?.opposingParty || "Not specified"}</p>
                  </div>

                  {/* Override Client */}
                  <div className="space-y-2">
                    <Label htmlFor="clientName">Override Client Name (optional)</Label>
                    <Input id="clientName" name="clientName" placeholder={caseData?.clientName} />
                  </div>

                  {/* Override Opponent */}
                  <div className="space-y-2">
                    <Label htmlFor="opposingParty">Override Opposing Party (optional)</Label>
                    <Input id="opposingParty" name="opposingParty" placeholder={caseData?.opposingParty || ""} />
                  </div>

                  {/* Additional Parties */}
                  <div className="space-y-2">
                    <Label>Additional Parties</Label>
                    <div className="space-y-2">
                      {additionalParties.map((party, index) => (
                        <div key={index} className="flex items-center gap-2 p-2 border rounded">
                          <Users className="h-4 w-4 text-muted-foreground" />
                          <span className="text-sm flex-1">{party.name} ({party.role})</span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => setAdditionalParties(additionalParties.filter((_, i) => i !== index))}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          const name = prompt("Enter party name:");
                          const role = prompt("Enter party role (e.g., Co-defendant, Third Party):");
                          if (name && role) {
                            setAdditionalParties([...additionalParties, { name, role }]);
                          }
                        }}
                      >
                        <Plus className="h-4 w-4 mr-2" />
                        Add Party
                      </Button>
                    </div>
                  </div>

                  {/* Court & Judge */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="court">{t("court")}</Label>
                      <Input id="court" name="court" placeholder={caseData?.court || ""} />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="judge">{t("judge")}</Label>
                      <Input id="judge" name="judge" />
                    </div>
                  </div>

                  {/* Filing Date */}
                  <div className="space-y-2">
                    <Label htmlFor="filingDate">{t("filingDate")}</Label>
                    <Input id="filingDate" name="filingDate" type="date" />
                  </div>
                </div>
                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => {
                    setIsCreateLinkedCaseOpen(false);
                    setAdditionalParties([]);
                  }}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createLinkedCase.isPending}>
                    {createLinkedCase.isPending ? t("creating") : t("createLinkedCase")}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

      {/* Add Case Update Dialog */}
      <Dialog open={isAddUpdateOpen} onOpenChange={setIsAddUpdateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const updateType = formData.get("updateType") as string;
              const customUpdateType = formData.get("customUpdateType") as string;
              
              createUpdate.mutate({
                caseId: id!,
                updateType: updateType === "custom" ? customUpdateType : updateType as any,
                title: formData.get("title") as string,
                description: formData.get("description") as string,
                outcome: formData.get("outcome") as string || undefined,
                nextSteps: formData.get("nextSteps") as string || undefined,
                hearingDate: formData.get("hearingDate") as string || undefined,
                judgmentDate: formData.get("judgmentDate") as string || undefined,
                appealPeriodDays: formData.get("appealPeriodDays") as string || undefined,
                customAppealPeriod: formData.get("customAppealPeriod") as string || undefined,
                isImportant: formData.get("isImportant") === "on",
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t("addUpdate")}</DialogTitle>
              <DialogDescription>
                Record important developments and milestones for this case
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Update Type */}
              <div className="space-y-2">
                <Label htmlFor="updateType">{t("updateType")} *</Label>
                <Select name="updateType" value={selectedUpdateType} onValueChange={setSelectedUpdateType} required>
                  <SelectTrigger>
                    <SelectValue placeholder="Select update type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hearing_scheduled">{t("hearingScheduled")}</SelectItem>
                    <SelectItem value="hearing_result">{t("hearingResult")}</SelectItem>
                    <SelectItem value="status_change">{t("statusChange")}</SelectItem>
                    <SelectItem value="judgment">{t("judgment")}</SelectItem>
                    <SelectItem value="settlement">{t("settlement")}</SelectItem>
                    <SelectItem value="appeal_filed">{t("appealFiled")}</SelectItem>
                    <SelectItem value="document_filed">{t("documentFiled")}</SelectItem>
                    <SelectItem value="payment_received">{t("paymentReceived")}</SelectItem>
                    <SelectItem value="deadline_approaching">{t("deadlineApproaching")}</SelectItem>
                    <SelectItem value="other">{t("other")}</SelectItem>
                    <SelectItem value="custom">Custom Update Type</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Custom Update Type Input - shown only when custom is selected */}
              {selectedUpdateType === 'custom' && (
                <div className="space-y-2">
                  <Label htmlFor="customUpdateType">Custom Update Type *</Label>
                  <Input 
                    id="customUpdateType"
                    name="customUpdateType"
                    placeholder="Enter your custom update type"
                    required
                  />
                </div>
              )}

              {/* Hearing Date - shown only for hearing_scheduled */}
              {selectedUpdateType === 'hearing_scheduled' && (
                <div className="space-y-2">
                  <Label htmlFor="hearingDate">New Hearing Date *</Label>
                  <Input 
                    id="hearingDate" 
                    name="hearingDate" 
                    type="datetime-local" 
                    required 
                  />
                </div>
              )}

              {/* Judgment Date and Appeal Period - shown only for judgment */}
              {selectedUpdateType === 'judgment' && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="judgmentDate">Judgment Date *</Label>
                    <Input 
                      id="judgmentDate" 
                      name="judgmentDate" 
                      type="date" 
                      required 
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="appealPeriodDays">Appeal Period (Days)</Label>
                    <Select name="appealPeriodDays" defaultValue="30">
                      <SelectTrigger>
                        <SelectValue placeholder="Select appeal period" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_applicable">Not Applicable</SelectItem>
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="10">10 days</SelectItem>
                        <SelectItem value="15">15 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                        <SelectItem value="60">60 days</SelectItem>
                        <SelectItem value="90">90 days</SelectItem>
                        <SelectItem value="custom">Custom Period</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="customAppealPeriod">Custom Appeal Period (Days)</Label>
                    <Input 
                      id="customAppealPeriod" 
                      name="customAppealPeriod" 
                      type="number" 
                      min="1"
                      placeholder="Enter custom period in days" 
                    />
                  </div>
                </>
              )}

              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="title">{t("title")}</Label>
                <Input id="title" name="title" placeholder="Brief summary of the update" />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">{t("description")} *</Label>
                <Textarea id="description" name="description" required rows={4} placeholder="Detailed description of what happened" />
              </div>

              {/* Outcome */}
              <div className="space-y-2">
                <Label htmlFor="outcome">{t("outcome")}</Label>
                <Textarea id="outcome" name="outcome" rows={3} placeholder="What was the result or outcome?" />
              </div>

              {/* Next Steps */}
              <div className="space-y-2">
                <Label htmlFor="nextSteps">{t("nextSteps")}</Label>
                <Textarea id="nextSteps" name="nextSteps" rows={3} placeholder="What actions need to be taken next?" />
              </div>

              {/* Important Flag */}
              <div className="flex items-center space-x-2">
                <input type="checkbox" id="isImportant" name="isImportant" className="rounded" />
                <Label htmlFor="isImportant" className="cursor-pointer">
                  {t("markAsImportant")}
                </Label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddUpdateOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={createUpdate.isPending}>
                {createUpdate.isPending ? t("saving") : t("addUpdate")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Case Update Dialog */}
      <Dialog open={isEditUpdateOpen} onOpenChange={setIsEditUpdateOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const hearingDateValue = formData.get("hearingDate") as string;
              const judgmentDateValue = formData.get("judgmentDate") as string;
              const appealPeriodDays = formData.get("appealPeriodDays") as string;
              const customAppealPeriod = formData.get("customAppealPeriod") as string;
              
              updateCaseUpdate.mutate({
                id: editingUpdate?.id,
                title: formData.get("title") as string || undefined,
                description: formData.get("description") as string || undefined,
                outcome: formData.get("outcome") as string || undefined,
                nextSteps: formData.get("nextSteps") as string || undefined,
                isImportant: formData.get("isImportant") === "on",
                hearingDate: hearingDateValue ? new Date(hearingDateValue).toISOString() : undefined,
                judgmentDate: judgmentDateValue ? new Date(judgmentDateValue).toISOString() : undefined,
                appealPeriodDays: appealPeriodDays || undefined,
                customAppealPeriod: customAppealPeriod || undefined,
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t("editUpdate")}</DialogTitle>
            </DialogHeader>

            <div className="space-y-4 py-4">
              {/* Title */}
              <div className="space-y-2">
                <Label htmlFor="edit-title">{t("title")}</Label>
                <Input id="edit-title" name="title" defaultValue={editingUpdate?.title} />
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="edit-description">{t("description")}</Label>
                <Textarea id="edit-description" name="description" rows={4} defaultValue={editingUpdate?.description} />
              </div>

              {/* Outcome */}
              <div className="space-y-2">
                <Label htmlFor="edit-outcome">{t("outcome")}</Label>
                <Textarea id="edit-outcome" name="outcome" rows={3} defaultValue={editingUpdate?.outcome} />
              </div>

              {/* Next Steps */}
              <div className="space-y-2">
                <Label htmlFor="edit-nextSteps">{t("nextSteps")}</Label>
                <Textarea id="edit-nextSteps" name="nextSteps" rows={3} defaultValue={editingUpdate?.nextSteps} />
              </div>

              {/* Conditional Date Fields based on Update Type */}
              {editingUpdate?.updateType === "hearing_scheduled" && (
                <div className="space-y-2">
                  <Label htmlFor="edit-hearingDate">Hearing Date *</Label>
                  <Input
                    id="edit-hearingDate"
                    name="hearingDate"
                    type="datetime-local"
                    defaultValue={
                      editingUpdate?.hearingDate
                        ? format(new Date(editingUpdate.hearingDate), "yyyy-MM-dd'T'HH:mm")
                        : ""
                    }
                  />
                </div>
              )}

              {editingUpdate?.updateType === "judgment" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="edit-judgmentDate">Judgment Date *</Label>
                    <Input
                      id="edit-judgmentDate"
                      name="judgmentDate"
                      type="date"
                      defaultValue={
                        editingUpdate?.judgmentDate
                          ? format(new Date(editingUpdate.judgmentDate), "yyyy-MM-dd")
                          : ""
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-appealPeriodDays">Appeal Period (Days)</Label>
                    <Select name="appealPeriodDays" defaultValue={editingUpdate?.appealPeriodDays?.toString() || "30"}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="not_applicable">Not Applicable</SelectItem>
                        <SelectItem value="7">7 days</SelectItem>
                        <SelectItem value="10">10 days</SelectItem>
                        <SelectItem value="15">15 days</SelectItem>
                        <SelectItem value="30">30 days</SelectItem>
                        <SelectItem value="60">60 days</SelectItem>
                        <SelectItem value="90">90 days</SelectItem>
                        <SelectItem value="custom">Custom Period</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="edit-customAppealPeriod">Custom Appeal Period (Days)</Label>
                    <Input
                      id="edit-customAppealPeriod"
                      name="customAppealPeriod"
                      type="number"
                      min="1"
                      placeholder="Enter custom period in days"
                    />
                  </div>
                </>
              )}

              {/* Important Flag */}
              <div className="flex items-center space-x-2">
                <input 
                  type="checkbox" 
                  id="edit-isImportant" 
                  name="isImportant" 
                  className="rounded" 
                  defaultChecked={editingUpdate?.isImportant}
                />
                <Label htmlFor="edit-isImportant" className="cursor-pointer">
                  {t("markAsImportant")}
                </Label>
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsEditUpdateOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={updateCaseUpdate.isPending}>
                {updateCaseUpdate.isPending ? t("saving") : t("saveChanges")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Expense Dialog */}
      <Dialog open={isAddExpenseOpen} onOpenChange={(open) => {
        setIsAddExpenseOpen(open);
        if (!open) {
          setExpenseReceiptFile(null);
          setSelectedExpenseType("");
          if (expenseReceiptInputRef.current) {
            expenseReceiptInputRef.current.value = '';
          }
        }
      }}>
        <DialogContent className="max-w-2xl">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const expenseType = formData.get("expenseType") as string;
              
              let attachmentUrl: string | undefined = undefined;
              
              // Upload file if selected
              if (expenseReceiptFile) {
                setUploadingReceipt(true);
                try {
                  const fileFormData = new FormData();
                  fileFormData.append('file', expenseReceiptFile);
                  
                  console.log('Uploading file:', expenseReceiptFile.name);
                  const response = await fetch('/api/upload', {
                    method: 'POST',
                    body: fileFormData,
                  });
                  
                  console.log('Upload response status:', response.status);
                  if (response.ok) {
                    const result = await response.json();
                    attachmentUrl = result.url;
                    console.log('Upload successful, URL:', attachmentUrl);
                  } else {
                    console.error('Upload failed with status:', response.status);
                  }
                } catch (error) {
                  console.error('File upload failed:', error);
                } finally {
                  setUploadingReceipt(false);
                }
              }
              
              console.log('Creating expense with attachmentUrl:', attachmentUrl);
              
              createExpense.mutate({
                caseId: id!,
                expenseType: expenseType as any,
                customExpenseType: expenseType === "other" ? (formData.get("customExpenseType") as string) : undefined,
                amount: parseFloat(formData.get("amount") as string),
                currency: formData.get("currency") as string || "AED",
                description: formData.get("description") as string || undefined,
                expenseDate: new Date(formData.get("expenseDate") as string),
                attachmentUrl: attachmentUrl,
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t("addExpense")}</DialogTitle>
              <DialogDescription>{t("addExpenseDescription")}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expenseType">{t("expenseType")}</Label>
                  <Select name="expenseType" required onValueChange={setSelectedExpenseType}>
                    <SelectTrigger>
                      <SelectValue placeholder={t("selectExpenseType")} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="filing_registration_fees">{t("filingRegistrationFees")}</SelectItem>
                      <SelectItem value="expert_expenses">{t("expertExpenses")}</SelectItem>
                      <SelectItem value="notification_expenses">{t("notificationExpenses")}</SelectItem>
                      <SelectItem value="petition_expenses">{t("petitionExpenses")}</SelectItem>
                      <SelectItem value="legal_notice_expenses">{t("legalNoticeExpenses")}</SelectItem>
                      <SelectItem value="translation_fees">{t("translationFees")}</SelectItem>
                      <SelectItem value="travel_expenses">{t("travelExpenses")}</SelectItem>
                      <SelectItem value="witness_fees">{t("witnessFees")}</SelectItem>
                      <SelectItem value="bailiff_enforcement_fees">{t("bailiffEnforcementFees")}</SelectItem>
                      <SelectItem value="appeal_fees">{t("appealFees")}</SelectItem>
                      <SelectItem value="consultation_fees">{t("consultationFees")}</SelectItem>
                      <SelectItem value="court_transcript_fees">{t("courtTranscriptFees")}</SelectItem>
                      <SelectItem value="document_preparation_fees">{t("documentPreparationFees")}</SelectItem>
                      <SelectItem value="other">{t("other")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="amount">{t("amount")}</Label>
                  <Input
                    id="amount"
                    name="amount"
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    placeholder="0.00"
                  />
                </div>
              </div>

              {/* Custom Expense Type Field - shown when "Other" is selected */}
              {selectedExpenseType === "other" && (
                <div className="space-y-2">
                  <Label htmlFor="customExpenseType">{t("customExpenseType")}</Label>
                  <Input
                    id="customExpenseType"
                    name="customExpenseType"
                    placeholder={t("enterCustomExpenseType")}
                    required={selectedExpenseType === "other"}
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="currency">{t("currency")}</Label>
                  <Select name="currency" defaultValue="AED">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((curr) => (
                        <SelectItem key={curr.code} value={curr.code}>
                          {curr.code} - {curr.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expenseDate">{t("expenseDate")}</Label>
                  <Input
                    id="expenseDate"
                    name="expenseDate"
                    type="date"
                    required
                    defaultValue={new Date().toISOString().split('T')[0]}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="description">{t("description")} ({t("optional")})</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder={t("expenseDescriptionPlaceholder")}
                  rows={3}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="receiptFile">{t("receiptFile")} ({t("optional")})</Label>
                <div className="flex items-center gap-2">
                  <Input
                    ref={expenseReceiptInputRef}
                    id="receiptFile"
                    type="file"
                    accept="image/*,.pdf"
                    onChange={(e) => {
                      console.log('File input changed, files:', e.target.files);
                      const file = e.target.files?.[0];
                      console.log('Selected file:', file);
                      if (file) {
                        console.log('File details:', {
                          name: file.name,
                          size: file.size,
                          type: file.type
                        });
                        setExpenseReceiptFile(file);
                        console.log('File state updated');
                      } else {
                        console.log('No file selected');
                      }
                    }}
                    className="cursor-pointer"
                  />
                  {expenseReceiptFile && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-green-600 font-medium">
                        ✓ {expenseReceiptFile.name}
                      </span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          console.log('Clearing file selection');
                          setExpenseReceiptFile(null);
                          if (expenseReceiptInputRef.current) {
                            expenseReceiptInputRef.current.value = '';
                        }
                      }}
                    >
                      Clear
                    </Button>
                    </div>
                  )}
                </div>
                {expenseReceiptFile && (
                  <p className="text-sm text-muted-foreground">
                    Selected: {expenseReceiptFile.name}
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsAddExpenseOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={createExpense.isPending || uploadingReceipt}>
                {uploadingReceipt ? "Uploading..." : createExpense.isPending ? t("saving") : t("addExpense")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Expense Dialog */}
      <Dialog open={isEditExpenseOpen} onOpenChange={(open) => {
        setIsEditExpenseOpen(open);
        if (!open) {
          setEditingExpense(null);
          setExpenseReceiptFile(null);
          if (expenseReceiptInputRef.current) {
            expenseReceiptInputRef.current.value = '';
          }
        }
      }}>
        <DialogContent className="max-w-2xl">
          {editingExpense && (
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                const expenseType = formData.get("expenseType") as string;
                
                let attachmentUrl: string | undefined = editingExpense.attachmentUrl;
                
                // Upload new file if selected
                if (expenseReceiptFile) {
                  setUploadingReceipt(true);
                  try {
                    const fileFormData = new FormData();
                    fileFormData.append('file', expenseReceiptFile);
                    
                    const response = await fetch('/api/upload', {
                      method: 'POST',
                      body: fileFormData,
                    });
                    
                    if (response.ok) {
                      const result = await response.json();
                      attachmentUrl = result.url;
                    }
                  } catch (error) {
                    console.error('File upload failed:', error);
                  } finally {
                    setUploadingReceipt(false);
                  }
                }
                
                updateExpense.mutate({
                  id: editingExpense.id,
                  expenseType: expenseType as any,
                  customExpenseType: expenseType === "other" ? (formData.get("customExpenseType") as string) : undefined,
                  amount: parseFloat(formData.get("amount") as string),
                  currency: formData.get("currency") as string,
                  description: formData.get("description") as string || undefined,
                  expenseDate: new Date(formData.get("expenseDate") as string),
                  attachmentUrl: attachmentUrl,
                });
              }}
            >
              <DialogHeader>
                <DialogTitle>{t("editExpense")}</DialogTitle>
                <DialogDescription>{t("editExpenseDescription")}</DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-expenseType">{t("expenseType")}</Label>
                    <Select name="expenseType" defaultValue={editingExpense.expenseType} required>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="filing_registration_fees">{t("filingRegistrationFees")}</SelectItem>
                        <SelectItem value="expert_expenses">{t("expertExpenses")}</SelectItem>
                        <SelectItem value="notification_expenses">{t("notificationExpenses")}</SelectItem>
                        <SelectItem value="petition_expenses">{t("petitionExpenses")}</SelectItem>
                        <SelectItem value="legal_notice_expenses">{t("legalNoticeExpenses")}</SelectItem>
                        <SelectItem value="other">{t("other")}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-amount">{t("amount")}</Label>
                    <Input
                      id="edit-amount"
                      name="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      defaultValue={editingExpense.amount}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-currency">{t("currency")}</Label>
                    <Select name="currency" defaultValue={editingExpense.currency}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {currencies.map((curr) => (
                          <SelectItem key={curr.code} value={curr.code}>
                            {curr.code} - {curr.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="edit-expenseDate">{t("expenseDate")}</Label>
                    <Input
                      id="edit-expenseDate"
                      name="expenseDate"
                      type="date"
                      required
                      defaultValue={new Date(editingExpense.expenseDate).toISOString().split('T')[0]}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-description">{t("description")} ({t("optional")})</Label>
                  <Textarea
                    id="edit-description"
                    name="description"
                    placeholder={t("expenseDescriptionPlaceholder")}
                    rows={3}
                    defaultValue={editingExpense.description || ""}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-receiptFile">{t("receiptFile")} ({t("optional")})</Label>
                  {editingExpense.attachmentUrl && !expenseReceiptFile && (
                    <div className="mb-2 p-2 bg-muted rounded">
                      <a href={editingExpense.attachmentUrl} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-600 hover:underline">
                        Current receipt
                      </a>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <Input
                      ref={expenseReceiptInputRef}
                      id="edit-receiptFile"
                      type="file"
                      accept="image/*,.pdf"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          setExpenseReceiptFile(file);
                        }
                      }}
                      className="cursor-pointer"
                    />
                    {expenseReceiptFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setExpenseReceiptFile(null);
                          if (expenseReceiptInputRef.current) {
                            expenseReceiptInputRef.current.value = '';
                          }
                        }}
                      >
                        Clear
                      </Button>
                    )}
                  </div>
                  {expenseReceiptFile && (
                    <p className="text-sm text-muted-foreground">
                      New file: {expenseReceiptFile.name}
                    </p>
                  )}
                </div>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditExpenseOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit" disabled={updateExpense.isPending || uploadingReceipt}>
                  {uploadingReceipt ? "Uploading..." : updateExpense.isPending ? t("saving") : t("saveChanges")}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Document Viewer Modal */}
      <Dialog open={documentViewerOpen} onOpenChange={setDocumentViewerOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] w-full h-full p-0">
          <DialogHeader className="p-4 border-b">
            <DialogTitle>Document Viewer</DialogTitle>
          </DialogHeader>
          <div className="relative w-full h-full flex flex-col">
            <div className="flex items-center justify-end p-4 border-b bg-background">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setDocumentViewerOpen(false)}
              >
                Close
              </Button>
            </div>
            <div className="flex-1 overflow-auto bg-gray-100 p-4">
              {loadingDocument ? (
                <div className="flex items-center justify-center h-full">
                  <p className="text-gray-500">Loading document...</p>
                </div>
              ) : viewingDocumentBase64 ? (
                <div className="w-full">
                  <img
                    src={viewingDocumentBase64}
                    alt="Receipt/Invoice"
                    className="w-full h-auto"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-center h-full">
                  <div className="text-center text-gray-500">
                    <p>No document available</p>
                  </div>
                </div>
              )}
            </div>
            <div className="p-4 border-t bg-background flex justify-between items-center">
              <a
                href={viewingDocumentUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="text-blue-600 hover:underline text-sm"
              >
                Open in New Tab
              </a>
              <a
                href={viewingDocumentUrl || '#'}
                download
                className="text-blue-600 hover:underline text-sm"
              >
                Download
              </a>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Link Case Dialog */}
      <Dialog open={isLinkCaseDialogOpen} onOpenChange={setIsLinkCaseDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("linkCase")}</DialogTitle>
            <DialogDescription>
              {t("linkCaseDescription")}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const selectedCaseId = formData.get("caseId") as string;
              if (selectedCaseId && id) {
                linkCases.mutate({
                  caseId1: id,
                  caseId2: selectedCaseId,
                });
              }
            }}
          >
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="caseId">{t("selectCase")}</Label>
                <Select name="caseId" required>
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectCaseToLink")} />
                  </SelectTrigger>
                  <SelectContent>
                    {allCases
                      ?.filter(c => c.id !== id && c.relatedCaseGroupId !== caseData?.relatedCaseGroupId)
                      .map((c) => (
                        <SelectItem key={c.id} value={c.id}>
                          {c.caseNumber} - {c.title}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setIsLinkCaseDialogOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={linkCases.isPending}>
                {linkCases.isPending ? t("linking") : t("linkCase")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Document Dialog */}
      <Dialog open={isAddDocumentOpen} onOpenChange={setIsAddDocumentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("addDocument")}</DialogTitle>
            <DialogDescription>
              {t("uploadNewDocumentToCase")}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              console.log('Form submitted');
              const formData = new FormData(e.currentTarget);
              const documentType = selectedDocumentType;
              
              console.log('Document type:', documentType);
              console.log('Upload file:', uploadFile);

              if (!uploadFile) {
                console.error('No file selected');
                toast.error(t("pleaseSelectFile"));
                return;
              }
              
              if (!documentType) {
                console.error('No document type selected');
                toast.error(t("selectCategory"));
                return;
              }

              try {
                console.log('Starting file upload...');
                // Upload file to server
                const fileFormData = new FormData();
                fileFormData.append("file", uploadFile);

                const uploadRes = await fetch("/api/upload", {
                  method: "POST",
                  body: fileFormData,
                  credentials: "include",
                });

                console.log('Upload response status:', uploadRes.status);
                if (!uploadRes.ok) {
                  const errorText = await uploadRes.text();
                  console.error('Upload failed:', errorText);
                  throw new Error("File upload failed");
                }

                const { url } = await uploadRes.json();
                console.log('File uploaded to:', url);

                // Create document record
                const title = formData.get("title") as string;
                const documentDate = formData.get("documentDate") as string;
                const docData = {
                  caseId: id!,
                  title: title || uploadFile.name,
                  description: formData.get("description") as string || undefined,
                  documentType: documentType as any,
                  documentDate: documentDate || undefined,
                  fileUrl: url,
                  fileSize: uploadFile.size,
                  mimeType: uploadFile.type,
                };
                console.log('Creating document with data:', docData);
                createDocument.mutate(docData);
                setIsAddDocumentOpen(false);
                setUploadFile(null);
                setSelectedDocumentType("");
              } catch (error) {
                console.error('Upload error:', error);
                toast.error(t("fileUploadFailed") + ": " + (error as Error).message);
              }
            }}
          >
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="documentType">{t("documentCategory")}</Label>
                <Select value={selectedDocumentType} onValueChange={setSelectedDocumentType} required>
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectCategory")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="memorandum">{t("memorandum")}</SelectItem>
                    <SelectItem value="document">{t("document")}</SelectItem>
                    <SelectItem value="notification">{t("notification")}</SelectItem>
                    <SelectItem value="expert_report">{t("expertReport")}</SelectItem>
                    <SelectItem value="other">{t("other")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="title">{t("documentTitle")} ({t("optional")})</Label>
                <Input
                  id="title"
                  name="title"
                  placeholder={t("enterDocumentTitle")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="description">{t("description")} ({t("optional")})</Label>
                <Textarea
                  id="description"
                  name="description"
                  placeholder={t("enterDescription")}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="documentDate">{t("documentDate")} ({t("optional")})</Label>
                <Input
                  id="documentDate"
                  name="documentDate"
                  type="date"
                  placeholder={t("selectDocumentDate")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="file">{t("selectFile")}</Label>
                <div className="border-2 border-dashed rounded-lg p-6 text-center hover:border-primary transition-colors cursor-pointer">
                  <Input
                    id="file"
                    type="file"
                    className="hidden"
                    onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                    required
                  />
                  <label htmlFor="file" className="cursor-pointer">
                    {uploadFile ? (
                      <div className="space-y-2">
                        <FileText className="h-10 w-10 mx-auto text-primary" />
                        <p className="font-medium">{uploadFile.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {(uploadFile.size / 1024).toFixed(1)} KB
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        <Upload className="h-10 w-10 mx-auto text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">
                          {t("clickToUpload")}
                        </p>
                      </div>
                    )}
                  </label>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsAddDocumentOpen(false);
                  setUploadFile(null);
                }}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={createDocument.isPending}>
                {createDocument.isPending ? t("uploading") : t("upload")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Document Dialog */}
      <Dialog open={isEditDocumentOpen} onOpenChange={setIsEditDocumentOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("editDocument")}</DialogTitle>
            <DialogDescription>
              {t("updateDocumentDetails")}
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const title = formData.get("title") as string;
              const description = formData.get("description") as string;
              const documentDate = formData.get("documentDate") as string;
              const newFile = formData.get("newFile") as File;
              
              let updateData: any = {
                id: editingDocument.id,
                title: title || undefined,
                description: description || undefined,
                documentDate: documentDate || undefined,
              };
              
              // If user selected a new file, upload it first
              if (newFile && newFile.size > 0) {
                try {
                  const fileFormData = new FormData();
                  fileFormData.append("file", newFile);
                  
                  const uploadRes = await fetch("/api/upload", {
                    method: "POST",
                    body: fileFormData,
                    credentials: "include",
                  });
                  
                  if (!uploadRes.ok) throw new Error("File upload failed");
                  
                  const { url } = await uploadRes.json();
                  updateData.fileUrl = url;
                  updateData.fileSize = newFile.size;
                  updateData.mimeType = newFile.type;
                } catch (error) {
                  toast.error(t("fileUploadFailed") + ": " + (error as Error).message);
                  return;
                }
              }
              
              updateDocument.mutate(updateData);
            }}
          >
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="edit-title">{t("title")} ({t("optional")})</Label>
                <Input
                  id="edit-title"
                  name="title"
                  defaultValue={editingDocument?.title || ""}
                  placeholder={t("enterDocumentTitle")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-description">{t("description")} ({t("optional")})</Label>
                <Textarea
                  id="edit-description"
                  name="description"
                  defaultValue={editingDocument?.description || ""}
                  placeholder={t("enterDocumentDescription")}
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-documentDate">{t("documentDate")} ({t("optional")})</Label>
                <Input
                  id="edit-documentDate"
                  name="documentDate"
                  type="date"
                  defaultValue={editingDocument?.documentDate || ""}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="newFile">{t("replaceFile")} ({t("optional")})</Label>
                <Input
                  id="newFile"
                  name="newFile"
                  type="file"
                />
                <p className="text-xs text-muted-foreground">
                  {t("leaveEmptyToKeepCurrentFile")}
                </p>
              </div>
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setIsEditDocumentOpen(false);
                  setEditingDocument(null);
                }}
              >
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={updateDocument.isPending}>
                {updateDocument.isPending ? t("updating") : t("update")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

