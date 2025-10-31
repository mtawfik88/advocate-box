import { useParams, Link, useLocation } from "wouter";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, FileText, Calendar, DollarSign, Clock, User, Edit, Trash2, Download, Plus, Eye } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { format } from "date-fns";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import DocumentUploadDialog from "@/components/DocumentUploadDialog";
import DocumentViewer from "@/components/DocumentViewer";

export default function GeneralWorkDetail() {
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

  const { data: work, isLoading } = trpc.generalWork.get.useQuery(
    { id: String(id) },
    { enabled: !!id }
  );

  const { data: documents, refetch: refetchDocuments } = trpc.generalWork.documents.useQuery(
    { workId: String(id) },
    { enabled: !!id }
  );

  const uploadDocument = trpc.generalWork.uploadDocument.useMutation({
    onSuccess: () => {
      refetchDocuments();
    },
  });

  const deleteWork = trpc.generalWork.delete.useMutation({
    onSuccess: () => {
      toast.success(t('workDeleted'));
      setLocation('/general-work');
    },
    onError: (error) => {
      toast.error(`${t('error')}: ${error.message}`);
    },
  });

  const handleDelete = () => {
    if (confirm(t('confirmDeleteWork'))) {
      deleteWork.mutate({ id: String(id) });
    }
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
          <Link href="/general-work">
            <button className="inline-flex items-center text-blue-600 hover:text-blue-700">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("backToGeneralWork")}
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
        <Link href="/general-work">
          <button className="inline-flex items-center text-gray-600 hover:text-gray-900 mb-4">
            <ArrowLeft className="w-4 h-4 mr-2" />
            {t("backToGeneralWork")}
          </button>
        </Link>
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{work.title}</h1>
            <p className="text-gray-600 mt-1">{t("workDetails")}</p>
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setLocation(`/general-work/${id}/edit`)}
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
          {/* Work Information Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-xl font-semibold mb-4 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-blue-600" />
              {t("workInformation")}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-gray-500">{t("workType")}</label>
                <p className="mt-1 text-gray-900 capitalize">{work.workType}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-500">{t("status")}</label>
                <p className="mt-1">
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    work.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                    work.status === 'in_progress' ? 'bg-blue-100 text-blue-800' :
                    work.status === 'completed' ? 'bg-green-100 text-green-800' :
                    'bg-red-100 text-red-800'
                  }`}>
                    {t(work.status)}
                  </span>
                </p>
              </div>
              {work.dueDate && (
                <div>
                  <label className="text-sm font-medium text-gray-500">{t("dueDate")}</label>
                  <p className="mt-1 text-gray-900 flex items-center">
                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                    {format(new Date(work.dueDate), 'PPP')}
                  </p>
                </div>
              )}
              {work.completionDate && (
                <div>
                  <label className="text-sm font-medium text-gray-500">{t("completionDate")}</label>
                  <p className="mt-1 text-gray-900 flex items-center">
                    <Calendar className="w-4 h-4 mr-2 text-gray-400" />
                    {format(new Date(work.completionDate), 'PPP')}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Description Card */}
          {work.description && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-xl font-semibold mb-4">{t("description")}</h2>
              <p className="text-gray-700 whitespace-pre-wrap">{work.description}</p>
            </div>
          )}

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
                    <div className="flex items-center">
                      <FileText className="w-4 h-4 mr-3 text-gray-400" />
                      <div>
                        <p className="font-medium">{doc.title || doc.documentType}</p>
                        <p className="text-sm text-gray-500">{doc.fileName || doc.title}</p>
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
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Financial Info Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <DollarSign className="w-5 h-5 mr-2 text-green-600" />
              {t("financialInfo")}
            </h2>
            <div className="space-y-3">
              {work.fee && (
                <div className="flex justify-between items-center">
                  <span className="text-gray-600">{t("fee")}</span>
                  <span className="font-semibold">{work.fee} AED</span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-gray-600">{t("paymentStatus")}</span>
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                  work.paymentStatus === 'paid' ? 'bg-green-100 text-green-800' :
                  work.paymentStatus === 'partial' ? 'bg-yellow-100 text-yellow-800' :
                  'bg-red-100 text-red-800'
                }`}>
                  {t(work.paymentStatus)}
                </span>
              </div>
            </div>
          </div>

          {/* Client Info Card */}
          {work.clientId && (
            <div className="bg-white rounded-lg shadow p-6">
              <h2 className="text-lg font-semibold mb-4 flex items-center">
                <User className="w-5 h-5 mr-2 text-blue-600" />
                {t("client")}
              </h2>
              <Link href={`/app/clients/${work.clientId}`}>
                <button className="text-blue-600 hover:text-blue-700 hover:underline">
                  {t("viewClient")}
                </button>
              </Link>
            </div>
          )}

          {/* Timeline Card */}
          <div className="bg-white rounded-lg shadow p-6">
            <h2 className="text-lg font-semibold mb-4 flex items-center">
              <Clock className="w-5 h-5 mr-2 text-gray-600" />
              {t("timeline")}
            </h2>
            <div className="space-y-3 text-sm">
              {work.createdAt && (
                <div>
                  <span className="text-gray-600">{t("created")}</span>
                  <p className="text-gray-900">{format(new Date(work.createdAt), 'PPP')}</p>
                </div>
              )}
              {work.updatedAt && (
                <div>
                  <span className="text-gray-600">{t("lastUpdated")}</span>
                  <p className="text-gray-900">{format(new Date(work.updatedAt), 'PPP')}</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Upload Dialog */}
      <DocumentUploadDialog
        open={uploadDialogOpen}
        onClose={() => setUploadDialogOpen(false)}
        onUpload={async (data) => {
          await uploadDocument.mutateAsync({
            workId: String(id),
            ...data,
          });
        }}
        documentTypes={[
          { value: "contract", label: t("contract") },
          { value: "invoice", label: t("invoice") },
          { value: "receipt", label: t("receipt") },
          { value: "correspondence", label: t("correspondence") },
          { value: "agreement", label: t("agreement") },
          { value: "report", label: t("report") },
          { value: "other", label: t("other") },
        ]}
        title={t("uploadWorkDocument")}
        description={t("uploadWorkDocumentDescription")}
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

