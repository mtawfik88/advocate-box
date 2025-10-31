import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Upload, FileText, Copy, Trash2, ExternalLink, Loader2, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { nanoid } from "nanoid";

export default function DraftAssistant() {
  const { t } = useTranslation();
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string>("");

  const { data: documents = [], refetch, isLoading } = trpc.draftDocuments.listMine.useQuery();
  
  console.log('[Frontend] Documents:', documents, 'Count:', documents.length, 'Loading:', isLoading);
  const deleteMutation = trpc.draftDocuments.delete.useMutation();
  const createDocMutation = trpc.draftDocuments.create.useMutation();

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setUploadProgress("Preparing upload...");

    try {
      for (const file of Array.from(files)) {
        console.log('Processing file:', file.name, 'Type:', file.type, 'Size:', file.size);
        
        const allowedTypes = [
          'application/pdf',
          'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
          'application/msword',
          'text/plain'
        ];
        
        // Also check file extension as fallback
        const fileExt = file.name.split('.').pop()?.toLowerCase();
        const allowedExtensions = ['pdf', 'docx', 'doc', 'txt'];
        
        if (!allowedTypes.includes(file.type) && !allowedExtensions.includes(fileExt || '')) {
          console.error('Unsupported file type:', file.type, 'Extension:', fileExt);
          toast.error(`${file.name}: Unsupported file type. Please upload PDF, DOCX, DOC, or TXT files.`);
          continue;
        }

        if (file.size > 10 * 1024 * 1024) {
          toast.error(`${file.name}: File too large (max 10MB)`);
          continue;
        }

        setUploadProgress(`Uploading ${file.name}...`);

        try {
          const fileExt = file.name.split('.').pop();
          const uniqueFilename = `draft-${nanoid()}.${fileExt}`;
          const s3Key = `draft-documents/${uniqueFilename}`;

          console.log('Uploading to S3 with key:', s3Key);

          const formData = new FormData();
          formData.append('file', file);
          formData.append('key', s3Key);

          const uploadResponse = await fetch('/api/storage/upload', {
            method: 'POST',
            body: formData,
          });

          console.log('Upload response status:', uploadResponse.status);

          if (!uploadResponse.ok) {
            const errorData = await uploadResponse.json().catch(() => ({ error: uploadResponse.statusText }));
            console.error('Upload failed:', errorData);
            throw new Error(errorData.error || `Upload failed: ${uploadResponse.statusText}`);
          }

          const { url } = await uploadResponse.json();
          console.log('File uploaded to:', url);

          setUploadProgress(`Saving ${file.name}...`);

          const docData = {
            id: nanoid(),
            filename: uniqueFilename,
            originalFilename: file.name,
            fileType: file.type || 'application/octet-stream',
            fileSize: file.size,
            s3Key,
            s3Url: url,
          };

          console.log('Creating document record:', docData);

          await createDocMutation.mutateAsync(docData);

          console.log('Document saved successfully');
          toast.success(`${file.name} uploaded successfully!`);
        } catch (fileError: any) {
          console.error(`Error uploading ${file.name}:`, fileError);
          toast.error(`${file.name}: ${fileError.message || 'Upload failed'}`);
        }
      }
    } catch (error: any) {
      console.error('Upload error:', error);
      toast.error(error.message || 'Upload failed');
    } finally {
      setUploading(false);
      setUploadProgress("");
      event.target.value = '';
      // Refetch to update the document list
      setTimeout(() => {
        refetch();
      }, 100);
    }
  };

  const handleDelete = async (id: string, filename: string) => {
    if (!confirm(`Delete ${filename}?`)) return;

    try {
      await deleteMutation.mutateAsync({ id });
      toast.success('Document deleted');
      await refetch();
    } catch (error) {
      toast.error('Failed to delete');
    }
  };

  const copyToClipboard = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success('URL copied!');
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  return (
    <div className="h-full flex flex-col md:flex-row gap-6 p-6">
      <div className="w-full md:w-96 space-y-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Upload className="w-5 h-5" />
              {t('uploadDocuments')}
            </CardTitle>
            <CardDescription>{t('dragDropFiles')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-lg p-6 text-center hover:border-blue-500 transition-colors">
              <input
                type="file"
                id="file-upload"
                className="hidden"
                accept=".pdf,.docx,.doc,.txt"
                multiple
                onChange={handleFileUpload}
                disabled={uploading}
              />
              <label htmlFor="file-upload" className="cursor-pointer">
                {uploading ? (
                  <div className="space-y-2">
                    <Loader2 className="w-12 h-12 mx-auto text-blue-500 animate-spin" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">{uploadProgress}</p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    <Upload className="w-12 h-12 mx-auto text-gray-400" />
                    <p className="text-sm text-gray-600 dark:text-gray-400">
                      Click to browse or drag files here
                    </p>
                    <p className="text-xs text-gray-500">PDF, DOCX, DOC, TXT (max 10MB)</p>
                  </div>
                )}
              </label>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="w-5 h-5" />
              {t('uploadedFiles')}
            </CardTitle>
            <CardDescription>
              {documents.length} {documents.length === 1 ? 'document' : 'documents'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
                </div>
              ) : documents.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">No documents uploaded yet</p>
              ) : (
                documents.map((doc: any) => (
                  <div
                    key={doc.id}
                    className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-800 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{doc.originalFilename}</p>
                      <p className="text-xs text-gray-500">{formatFileSize(doc.fileSize)}</p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => copyToClipboard(doc.s3Url)}
                        title="Copy URL"
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => window.open(doc.s3Url, '_blank')}
                        title="Open"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(doc.id, doc.originalFilename)}
                        title="Delete"
                      >
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">{t('tips')}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                <span>{t('tip1')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                <span>{t('tip2')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                <span>{t('tip3')}</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-green-500 flex-shrink-0" />
                <span>Copy document URLs and share them with the assistant</span>
              </li>
            </ul>
          </CardContent>
        </Card>
      </div>

      <Card className="flex-1 flex flex-col min-h-[600px]">
        <CardHeader>
          <CardTitle>{t('draftAssistant')}</CardTitle>
          <CardDescription>{t('draftAssistantDescription')}</CardDescription>
        </CardHeader>
        <CardContent className="flex-1 p-0">
          <iframe
            src="https://www.chatbase.co/chatbot-iframe/pz4ZFxKZB8faZFVAtd0k8"
            title="Legal Draft Assistant"
            className="w-full h-full min-h-[500px] border-0"
          />
        </CardContent>
      </Card>
    </div>
  );
}
