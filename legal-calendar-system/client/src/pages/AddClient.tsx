import { useState } from "react";
import { useLocation } from "wouter";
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
import { ArrowLeft, UserPlus, Briefcase, FileText } from "lucide-react";
import FileUpload from "@/components/FileUpload";
import FileUploadWithExpiry, { FileWithExpiry } from "@/components/FileUploadWithExpiry";


export default function AddClient() {
  const { t } = useTranslation();
  const [, setLocation] = useLocation();


  const [formData, setFormData] = useState({
    name: "",
    clientType: "individual" as "individual" | "company" | "government" | "organization",
    phone: "",
    email: "",
    address: "",
    city: "",
    country: "",
    nationalId: "",
    passportNumber: "",
    tradeLicenseNumber: "",
    taxNumber: "",
    notes: "",
  });

  const [workType, setWorkType] = useState<string | undefined>(undefined);
  const [addCase, setAddCase] = useState(false);

  const [caseData, setCaseData] = useState({
    title: "",
    caseNumber: "",
    caseYear: new Date().getFullYear(),
    caseType: "civil" as "civil" | "criminal" | "commercial" | "family" | "labor" | "administrative" | "appeal",
    description: "",
    court: "",
    judge: "",
    opposingPartyName: "",
    opposingPartyPhone: "",
    opposingPartyEmail: "",
  });

  const [generalWorkData, setGeneralWorkData] = useState({
    title: "",
    description: "",
    fee: 0,
    dueDate: "",
  });

  const [documents, setDocuments] = useState<{
    idDocument?: FileWithExpiry[];
    passportDocument?: FileWithExpiry[];
    addressProof?: FileWithExpiry[];
    tradeLicense?: FileWithExpiry[];
    moa?: FileWithExpiry[];
    managerId?: FileWithExpiry[];
    caseDocuments?: File[];
    workDocuments?: File[];
  }>({});

  const createClientMutation = trpc.clients.create.useMutation();
  const createCaseMutation = trpc.cases.create.useMutation();
  const createGeneralWorkMutation = trpc.generalWork.create.useMutation();

  const uploadClientDocumentMutation = trpc.clients.uploadDocument.useMutation();

  const uploadDocuments = async (clientId: string, docType: string, files: FileWithExpiry[]) => {
    for (const fileWithExpiry of files) {
      try {
        const formData = new FormData();
        formData.append('file', fileWithExpiry.file);
        formData.append('key', `clients/${clientId}/${Date.now()}_${fileWithExpiry.file.name}`);
        
        const uploadResponse = await fetch('/api/upload', {
          method: 'POST',
          body: formData,
        });
        
        if (!uploadResponse.ok) {
          throw new Error('File upload failed');
        }
        
        const { url } = await uploadResponse.json();
        
        await uploadClientDocumentMutation.mutateAsync({
          clientId,
          title: fileWithExpiry.file.name,
          documentType: docType as any,
          fileUrl: url,
          fileSize: fileWithExpiry.file.size,
          mimeType: fileWithExpiry.file.type,
          expiryDate: fileWithExpiry.expiryDate ? new Date(fileWithExpiry.expiryDate) : undefined,
        });
      } catch (error) {
        console.error(`Failed to upload ${fileWithExpiry.file.name}:`, error);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      // Create client first
      const clientResult = await createClientMutation.mutateAsync(formData);
      const clientId = clientResult.id;
      
      if (!clientId) {
        throw new Error('Client creation failed - no ID returned');
      }

      // Upload client documents
      const uploadPromises = [];
      if (documents.idDocument?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'national_id', documents.idDocument));
      }
      if (documents.passportDocument?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'passport', documents.passportDocument));
      }
      if (documents.addressProof?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'other', documents.addressProof));
      }
      if (documents.tradeLicense?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'trade_license', documents.tradeLicense));
      }
      if (documents.moa?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'other', documents.moa));
      }
      if (documents.managerId?.length) {
        uploadPromises.push(uploadDocuments(clientId, 'other', documents.managerId));
      }
      
      await Promise.all(uploadPromises);

      // If work type is case work, create case
      if (workType === "caseWork" && addCase) {
        await createCaseMutation.mutateAsync({
          ...caseData,
          clientId,
          clientName: formData.name,
          status: "active",
          priority: "medium",
          filingDate: new Date(),
        });
      }

      // If work type is other, create general work
      if (workType && workType !== "caseWork") {
        await createGeneralWorkMutation.mutateAsync({
          clientId,
          title: generalWorkData.title || `${t(workType)} - ${formData.name}`,
          description: generalWorkData.description,
          workType: workType as any,
          fee: generalWorkData.fee,
          dueDate: generalWorkData.dueDate ? new Date(generalWorkData.dueDate) : undefined,
        });
      }

      alert(t("success") + ": " + (t("clientCreated") || "Client created successfully"));

      setLocation("/app/clients");
    } catch (error) {
      console.error('Client creation error:', error);
      alert(t("error") + ": " + (error instanceof Error ? error.message : "Failed to create client"));
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button
          variant="outline"
          size="icon"
          onClick={() => setLocation("/app/clients")}
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-3xl font-bold">{t("addNewClient")}</h1>
          <p className="text-muted-foreground">{t("clientFormDescription")}</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserPlus className="h-5 w-5" />
              {t("basicInformation")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="name">{t("clientName")} *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="clientType">{t("clientType")}</Label>
                <Select
                  value={formData.clientType}
                  onValueChange={(value: any) => setFormData({ ...formData, clientType: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">{t("individual") || "Individual"}</SelectItem>
                    <SelectItem value="company">{t("company") || "Company"}</SelectItem>
                    <SelectItem value="government">{t("government") || "Government"}</SelectItem>
                    <SelectItem value="organization">{t("organization") || "Organization"}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="phone">{t("phone")}</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="address">{t("address")}</Label>
              <Input
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              />
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="city">{t("city")}</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="country">{t("country")}</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* KYC Documents */}
        <Card>
          <CardHeader>
            <CardTitle>{t("kycDocuments")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="nationalId">{t("nationalId")}</Label>
                <Input
                  id="nationalId"
                  value={formData.nationalId}
                  onChange={(e) => setFormData({ ...formData, nationalId: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="passportNumber">{t("passportNumber")}</Label>
                <Input
                  id="passportNumber"
                  value={formData.passportNumber}
                  onChange={(e) => setFormData({ ...formData, passportNumber: e.target.value })}
                />
              </div>
            </div>

            {formData.clientType === "company" && (
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="tradeLicenseNumber">{t("tradeLicenseNumber")}</Label>
                  <Input
                    id="tradeLicenseNumber"
                    value={formData.tradeLicenseNumber}
                    onChange={(e) => setFormData({ ...formData, tradeLicenseNumber: e.target.value })}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="taxNumber">{t("taxNumber")}</Label>
                  <Input
                    id="taxNumber"
                    value={formData.taxNumber}
                    onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                  />
                </div>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="notes">{t("notes")}</Label>
              <Textarea
                id="notes"
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Document Upload Section */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" />
              {t("requiredDocuments")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {formData.clientType === "individual" && (
              <div className="space-y-4">
                <FileUploadWithExpiry
                  label={t("idDocument")}
                  name="id_document"
                  onChange={(files) => setDocuments({ ...documents, idDocument: files })}
                  value={documents.idDocument}
                  showExpiryDate={true}
                />
                <FileUploadWithExpiry
                  label={t("passportDocument")}
                  name="passport_document"
                  onChange={(files) => setDocuments({ ...documents, passportDocument: files })}
                  value={documents.passportDocument}
                  showExpiryDate={true}
                />
                <FileUploadWithExpiry
                  label={t("addressProof")}
                  name="address_proof"
                  onChange={(files) => setDocuments({ ...documents, addressProof: files })}
                  value={documents.addressProof}
                  showExpiryDate={true}
                />
              </div>
            )}
            
            {formData.clientType === "company" && (
              <div className="space-y-4">
                <FileUploadWithExpiry
                  label={t("tradeLicenseDoc")}
                  name="trade_license"
                  onChange={(files) => setDocuments({ ...documents, tradeLicense: files })}
                  value={documents.tradeLicense}
                  showExpiryDate={true}
                />
                <FileUploadWithExpiry
                  label={t("moaDocument")}
                  name="moa_document"
                  onChange={(files) => setDocuments({ ...documents, moa: files })}
                  value={documents.moa}
                  showExpiryDate={true}
                />
                <FileUploadWithExpiry
                  label={t("managerIdDoc")}
                  name="manager_id"
                  onChange={(files) => setDocuments({ ...documents, managerId: files })}
                  value={documents.managerId}
                  showExpiryDate={true}
                />
              </div>
            )}
            
            {formData.clientType !== "individual" && formData.clientType !== "company" && (
              <p className="text-sm text-muted-foreground">
                {t("selectClientTypeForDocuments")}
              </p>
            )}
          </CardContent>
        </Card>

        {/* Work Type Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Briefcase className="h-5 w-5" />
              {t("workType")}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="workType">{t("selectWorkType")}</Label>
              <Select value={workType} onValueChange={setWorkType}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectWorkType")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="caseWork">{t("caseWork")}</SelectItem>
                  <SelectItem value="consultation">{t("consultation")}</SelectItem>
                  <SelectItem value="legal_notice">{t("legalNotice")}</SelectItem>
                  <SelectItem value="contract_drafting">{t("contractDrafting")}</SelectItem>
                  <SelectItem value="contract_review">{t("contractReview")}</SelectItem>
                  <SelectItem value="legal_opinion">{t("legalOpinion")}</SelectItem>
                  <SelectItem value="document_translation">{t("documentTranslation")}</SelectItem>
                  <SelectItem value="notarization">{t("notarization")}</SelectItem>
                  <SelectItem value="registration">{t("registration")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Case Form (Conditional) */}
            {workType === "caseWork" && (
              <div className="space-y-4 border-t pt-4">
                <div className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    id="addCase"
                    checked={addCase}
                    onChange={(e) => setAddCase(e.target.checked)}
                    className="h-4 w-4"
                  />
                  <Label htmlFor="addCase" className="font-semibold">
                    {t("addCaseForClient")}
                  </Label>
                </div>

                {addCase && (
                  <div className="space-y-4 pl-6 border-l-2">
                    <p className="text-sm text-muted-foreground">{t("caseWillBeCreated")}</p>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="caseTitle">{t("caseTitle")} *</Label>
                        <Input
                          id="caseTitle"
                          value={caseData.title}
                          onChange={(e) => setCaseData({ ...caseData, title: e.target.value })}
                          required={addCase}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="caseNumber">{t("caseNumber")} *</Label>
                        <Input
                          id="caseNumber"
                          value={caseData.caseNumber}
                          onChange={(e) => setCaseData({ ...caseData, caseNumber: e.target.value })}
                          required={addCase}
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="caseYear">{t("caseYear")}</Label>
                        <Input
                          id="caseYear"
                          type="number"
                          value={caseData.caseYear}
                          onChange={(e) => setCaseData({ ...caseData, caseYear: parseInt(e.target.value) })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="caseType">{t("caseType")}</Label>
                        <Select
                          value={caseData.caseType}
                          onValueChange={(value: any) => setCaseData({ ...caseData, caseType: value })}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="civil">{t("civil")}</SelectItem>
                            <SelectItem value="criminal">{t("criminal")}</SelectItem>
                            <SelectItem value="commercial">{t("commercial")}</SelectItem>
                            <SelectItem value="family">{t("family")}</SelectItem>
                            <SelectItem value="labor">{t("labor")}</SelectItem>
                            <SelectItem value="administrative">{t("administrative")}</SelectItem>
                            <SelectItem value="appeal">{t("appeal")}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="caseDescription">{t("description")}</Label>
                      <Textarea
                        id="caseDescription"
                        value={caseData.description}
                        onChange={(e) => setCaseData({ ...caseData, description: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="court">{t("court")}</Label>
                        <Input
                          id="court"
                          value={caseData.court}
                          onChange={(e) => setCaseData({ ...caseData, court: e.target.value })}
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor="judge">{t("judge")}</Label>
                        <Input
                          id="judge"
                          value={caseData.judge}
                          onChange={(e) => setCaseData({ ...caseData, judge: e.target.value })}
                        />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="opposingPartyName">{t("opposingParty")}</Label>
                      <Input
                        id="opposingPartyName"
                        value={caseData.opposingPartyName}
                        onChange={(e) => setCaseData({ ...caseData, opposingPartyName: e.target.value })}
                      />
                    </div>

                    {/* Case Documents */}
                    <div className="mt-4">
                      <FileUpload
                        label={t("caseDocuments")}
                        name="case_documents"
                        multiple
                        onChange={(files) => setDocuments({ ...documents, caseDocuments: files })}
                        value={documents.caseDocuments}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* General Work Form (Conditional) */}
            {workType && workType !== "caseWork" && (
              <div className="space-y-4 border-t pt-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="workTitle">{t("workTitle")}</Label>
                    <Input
                      id="workTitle"
                      value={generalWorkData.title}
                      onChange={(e) => setGeneralWorkData({ ...generalWorkData, title: e.target.value })}
                      placeholder={`${t(workType)} - ${formData.name}`}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="workDescription">{t("workDescription")}</Label>
                    <Textarea
                      id="workDescription"
                      value={generalWorkData.description}
                      onChange={(e) => setGeneralWorkData({ ...generalWorkData, description: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="fee">{t("fee")}</Label>
                      <Input
                        id="fee"
                        type="number"
                        value={generalWorkData.fee}
                        onChange={(e) => setGeneralWorkData({ ...generalWorkData, fee: parseFloat(e.target.value) })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="dueDate">{t("dueDate")}</Label>
                      <Input
                        id="dueDate"
                        type="date"
                        value={generalWorkData.dueDate}
                        onChange={(e) => setGeneralWorkData({ ...generalWorkData, dueDate: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Work Documents */}
                  <div className="mt-4">
                    <FileUpload
                      label={t("workDocuments")}
                      name="work_documents"
                      multiple
                      onChange={(files) => setDocuments({ ...documents, workDocuments: files })}
                      value={documents.workDocuments}
                    />
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Submit Button */}
        <div className="flex justify-end gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => setLocation("/app/clients")}
          >
            {t("cancel")}
          </Button>
          <Button
            type="submit"
            disabled={createClientMutation.isPending}
          >
            {createClientMutation.isPending ? t("creating") : t("addClient")}
          </Button>
        </div>
      </form>
    </div>
  );
}

