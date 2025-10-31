import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Briefcase, Phone, Mail, MapPin, FileText, Calendar, Plus, Edit, Trash2, Download, Eye } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import DocumentUploadDialog from "@/components/DocumentUploadDialog";
import DocumentViewer from "@/components/DocumentViewer";

export default function ClientDetail() {
  const { t } = useTranslation();
  const { id } = useParams();
  const [, setLocation] = useLocation();
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [viewerOpen, setViewerOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);

  const handleViewDocument = (doc: any) => {
    setSelectedDocument(doc);
    setViewerOpen(true);
  };

  const { data: client, isLoading, refetch } = trpc.clients.get.useQuery(
    { id: String(id) },
    { enabled: !!id }
  );

  const { data: cases } = trpc.clients.cases.useQuery(
    { clientId: String(id) },
    { enabled: !!id }
  );

  const { data: work } = trpc.clients.work.useQuery(
    { clientId: String(id) },
    { enabled: !!id }
  );

  const { data: documents, refetch: refetchDocuments } = trpc.clients.documents.useQuery(
    { clientId: String(id) },
    { enabled: !!id }
  );

  const uploadDocument = trpc.clients.uploadDocument.useMutation({
    onSuccess: () => {
      refetchDocuments();
    },
  });

  const deleteClient = trpc.clients.delete.useMutation({
    onSuccess: () => {
      toast.success(t('clientDeleted'));
      setLocation('/app/clients');
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const handleDelete = () => {
    if (confirm(t('confirmDeleteClient'))) {
      deleteClient.mutate({ id: String(id) });
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-4">{t("clientNotFound")}</h2>
          <Link href="/app/clients">
            <button className="inline-flex items-center text-blue-600 hover:text-blue-700">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("backToClients")}
            </button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Header */}
      <div className="mb-6">
        <Link href="/app/clients">
          <button className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("backToClients")}
          </button>
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{client.name}</h1>
            <p className="text-gray-600 mt-1">{t("clientDetails")}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="default"
              size="sm"
              onClick={() => setLocation(`/general-work/add?clientId=${id}&clientName=${encodeURIComponent(client.name)}`)}
            >
              <Plus className="w-4 h-4 mr-2" />
              {t("addWork")}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation(`/app/clients/${id}/edit`)}
            >
              <Edit className="w-4 h-4 mr-2" />
              {t("edit")}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={handleDelete}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {t("delete")}
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Briefcase className="w-5 h-5 mr-2 text-blue-600" />
              {t("basicInformation")}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">{t("clientType")}</label>
                <p className="mt-1 text-gray-900 capitalize">{client.clientType}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">{t("status")}</label>
                <p className="mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    client.status === 'active' ? 'bg-green-100 text-green-800' :
                    client.status === 'inactive' ? 'bg-gray-100 text-gray-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {t(client.status)}
                  </span>
                </p>
              </div>
            </div>
          </div>

          {/* Contact Information Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <Phone className="w-5 h-5 mr-2 text-blue-600" />
              {t("contactInformation")}
            </h2>
            <div className="space-y-3">
              {client.phone && (
                <div className="flex items-center">
                  <Phone className="w-4 h-4 mr-3 text-gray-400" />
                  <span>{client.phone}</span>
                </div>
              )}
              {client.email && (
                <div className="flex items-center">
                  <Mail className="w-4 h-4 mr-3 text-gray-400" />
                  <span>{client.email}</span>
                </div>
              )}
              {client.address && (
                <div className="flex items-start">
                  <MapPin className="w-4 h-4 mr-3 text-gray-400 mt-1" />
                  <div>
                    <p>{client.address}</p>
                    {client.city && <p className="text-gray-600">{client.city}, {client.country}</p>}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* KYC Documents Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-blue-600" />
              {t("kycDocuments")}
            </h2>
            <div className="space-y-6">
              {/* KYC Information Numbers */}
              <div>
                <h3 className="text-sm font-semibold text-gray-700 mb-3">{t("documentNumbers")}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-500">{t("nationalId")}</label>
                    <p className="mt-1 text-gray-900">{client.nationalId || <span className="text-gray-400 italic">{t("notProvided")}</span>}</p>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-gray-500">{t("passportNumber")}</label>
                    <p className="mt-1 text-gray-900">{client.passportNumber || <span className="text-gray-400 italic">{t("notProvided")}</span>}</p>
                  </div>
                  {client.clientType === "company" && (
                    <>
                      <div>
                        <label className="text-sm font-medium text-gray-500">{t("tradeLicenseNumber")}</label>
                        <p className="mt-1 text-gray-900">{client.tradeLicenseNumber || <span className="text-gray-400 italic">{t("notProvided")}</span>}</p>
                      </div>
                      <div>
                        <label className="text-sm font-medium text-gray-500">{t("taxNumber")}</label>
                        <p className="mt-1 text-gray-900">{client.taxNumber || <span className="text-gray-400 italic">{t("notProvided")}</span>}</p>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* KYC Document Files */}
              <div>
                <div className="flex justify-between items-center mb-3">
                  <h3 className="text-sm font-semibold text-gray-700">{t("uploadedDocuments")}</h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setUploadDialogOpen(true)}
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    {t("uploadDocument")}
                  </Button>
                </div>
                {documents && documents.filter((doc: any) => 
                  ['id_document', 'national_id', 'passport', 'trade_license', 'tax_certificate', 'moa', 'manager_id', 'address_proof'].includes(doc.documentType)
                ).length > 0 ? (
                  <div className="space-y-2">
                    {documents.filter((doc: any) => 
                      ['id_document', 'national_id', 'passport', 'trade_license', 'tax_certificate', 'moa', 'manager_id', 'address_proof'].includes(doc.documentType)
                    ).map((doc: any) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div className="flex items-center flex-1">
                          <FileText className="w-4 h-4 mr-3 text-gray-400" />
                          <div className="flex-1">
                            <p className="font-medium text-sm">{doc.title || doc.documentType}</p>
                            <p className="text-xs text-gray-500">{doc.fileName || doc.title}</p>
                            {doc.expiryDate && (
                              <p className="text-xs mt-1">
                                <span className="text-gray-600">{t("expiryDate")}: </span>
                                <span className={`font-medium ${
                                  new Date(doc.expiryDate) < new Date() 
                                    ? 'text-red-600' 
                                    : new Date(doc.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                                    ? 'text-orange-600'
                                    : 'text-green-600'
                                }`}>
                                  {format(new Date(doc.expiryDate), 'PPP')}
                                </span>
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="ghost" size="sm" onClick={() => handleViewDocument(doc)}>
                            <Eye className="w-4 h-4" />
                          </Button>
                          <Button variant="ghost" size="sm" onClick={() => window.open(doc.fileUrl, '_blank')}>
                            <Download className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-6 bg-gray-50 rounded-lg">
                    <FileText className="w-8 h-8 mx-auto text-gray-400 mb-2" />
                    <p className="text-sm text-gray-500">{t("noKycDocumentsUploaded")}</p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Documents Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-xl font-semibold flex items-center">
                <FileText className="w-5 h-5 mr-2 text-blue-600" />
                {t("documents")} ({documents?.length || 0})
              </h2>
              <Button
                size="sm"
                onClick={() => setUploadDialogOpen(true)}
              >
                <Plus className="w-4 h-4 mr-2" />
                {t("uploadDocument")}
              </Button>
            </div>
            {documents && documents.length > 0 ? (
              <div className="space-y-2">
                {documents.map((doc: any) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center flex-1">
                      <FileText className="w-4 h-4 mr-3 text-gray-400" />
                      <div className="flex-1">
                        <p className="font-medium">{doc.title || doc.documentType}</p>
                        <p className="text-sm text-gray-500">{doc.fileName || doc.title}</p>
                        {doc.expiryDate && (
                          <p className="text-xs mt-1">
                            <span className="text-gray-600">{t("expiryDate")}: </span>
                            <span className={`font-medium ${
                              new Date(doc.expiryDate) < new Date() 
                                ? 'text-red-600' 
                                : new Date(doc.expiryDate) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
                                ? 'text-orange-600'
                                : 'text-green-600'
                            }`}>
                              {format(new Date(doc.expiryDate), 'PPP')}
                            </span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm" onClick={() => handleViewDocument(doc)}>
                        <Eye className="w-4 h-4" />
                      </Button>
                      <Button variant="ghost" size="sm" onClick={() => window.open(doc.fileUrl, '_blank')}>
                        <Download className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-center text-gray-500 py-4">{t("noDocuments")}</p>
            )}
          </div>

          {/* Cases Card */}
          {cases && cases.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <Briefcase className="w-5 h-5 mr-2 text-blue-600" />
                {t("cases")} ({cases.length})
              </h2>
              <div className="space-y-2">
                {cases.map((caseItem: any) => (
                  <Link key={caseItem.id} href={`/app/cases/${caseItem.id}`}>
                    <div className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{caseItem.title}</p>
                          <p className="text-sm text-gray-500">#{caseItem.caseNumber}/{caseItem.caseYear}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          caseItem.status === 'active' ? 'bg-green-100 text-green-800' :
                          caseItem.status === 'closed' ? 'bg-gray-100 text-gray-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t(caseItem.status)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* General Work Card */}
          {work && work.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4 flex items-center">
                <FileText className="w-5 h-5 mr-2 text-blue-600" />
                {t("generalWork")} ({work.length})
              </h2>
              <div className="space-y-2">
                {work.map((workItem: any) => (
                  <Link key={workItem.id} href={`/general-work/${workItem.id}`}>
                    <div className="p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer">
                      <div className="flex justify-between items-start">
                        <div>
                          <p className="font-medium">{workItem.title}</p>
                          <p className="text-sm text-gray-500 capitalize">{workItem.workType}</p>
                        </div>
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                          workItem.status === 'completed' ? 'bg-green-100 text-green-800' :
                          workItem.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {t(workItem.status)}
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Quick Stats Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4">{t("quickStats")}</h2>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-600">{t("totalCases")}</span>
                <span className="font-semibold">{cases?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">{t("activeCases")}</span>
                <span className="font-semibold text-green-600">
                  {cases?.filter((c: any) => c.status === 'active').length || 0}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">{t("generalWork")}</span>
                <span className="font-semibold">{work?.length || 0}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-600">{t("documents")}</span>
                <span className="font-semibold">{documents?.length || 0}</span>
              </div>
            </div>
          </div>

          {/* Client Since Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <Calendar className="w-5 h-5 mr-2 text-blue-600" />
              {t("clientSince")}
            </h2>
            <div className="space-y-3">
              {client.createdAt && (
                <div>
                  <span className="text-gray-600">{t("registeredOn")}</span>
                  <p className="text-gray-900 font-medium">{format(new Date(client.createdAt), 'PPP')}</p>
                </div>
              )}
              {client.createdAt && (
                <div>
                  <span className="text-gray-600">{t("memberFor")}</span>
                  <p className="text-gray-900 font-medium">
                    {Math.floor((new Date().getTime() - new Date(client.createdAt).getTime()) / (1000 * 60 * 60 * 24))} {t("days")}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Notes Card */}
          {client.notes && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-3">{t("notes")}</h2>
              <p className="text-gray-700 text-sm whitespace-pre-wrap">{client.notes}</p>
            </div>
          )}
        </div>
      </div>

      {/* Document Upload Dialog */}
      <DocumentUploadDialog
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onUpload={async (data) => {
          await uploadDocument.mutateAsync({
            clientId: String(id),
            ...data,
          });
        }}
        documentTypes={[
          { value: "national_id", label: t("nationalId") },
          { value: "passport", label: t("passportNumber") },
          { value: "trade_license", label: t("tradeLicense") },
          { value: "tax_certificate", label: t("taxCertificate") },
          { value: "poa", label: t("poa") },
          { value: "contract", label: t("contract") },
          { value: "other", label: t("other") },
        ]}
        title={t("uploadClientDocument")}
        description={t("uploadClientDocumentDescription")}
      />

      {selectedDocument && (
        <DocumentViewer
          open={viewerOpen}
          onClose={() => setViewerOpen(false)}
          document={selectedDocument}
        />
      )}
    </div>
  );
}

