import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Download, X, ZoomIn, ZoomOut, RotateCw } from "lucide-react";
import { useTranslation } from "react-i18next";

interface DocumentViewerProps {
  open: boolean;
  onClose: () => void;
  document: {
    title: string;
    fileUrl: string;
    mimeType: string;
    fileName: string;
  };
}

export default function DocumentViewer({
  open,
  onClose,
  document,
}: DocumentViewerProps) {
  const { t } = useTranslation();
  const [zoom, setZoom] = useState(100);
  const [rotation, setRotation] = useState(0);

  const handleDownload = () => {
    window.open(document.fileUrl, '_blank');
  };

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(prev + 25, 200));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(prev - 25, 50));
  };

  const handleRotate = () => {
    setRotation((prev) => (prev + 90) % 360);
  };

  const isImage = document.mimeType.startsWith("image/");
  const isPDF = document.mimeType === "application/pdf";
  const isText = document.mimeType.startsWith("text/");

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-5xl h-[90vh] flex flex-col">
        <DialogHeader>
          <div className="flex items-center justify-between">
            <DialogTitle>{document.title || document.fileName}</DialogTitle>
            <div className="flex items-center gap-2">
              {(isImage || isPDF) && (
                <>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleZoomOut}
                    disabled={zoom <= 50}
                  >
                    <ZoomOut className="h-4 w-4" />
                  </Button>
                  <span className="text-sm text-muted-foreground min-w-[60px] text-center">
                    {zoom}%
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={handleZoomIn}
                    disabled={zoom >= 200}
                  >
                    <ZoomIn className="h-4 w-4" />
                  </Button>
                </>
              )}
              {isImage && (
                <Button
                  variant="outline"
                  size="icon"
                  onClick={handleRotate}
                >
                  <RotateCw className="h-4 w-4" />
                </Button>
              )}
              <Button
                variant="outline"
                size="icon"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-auto bg-gray-50 rounded-lg p-4">
          <div className="flex items-center justify-center min-h-full">
            {isImage && (
              <img
                src={document.fileUrl}
                alt={document.title}
                style={{
                  transform: `scale(${zoom / 100}) rotate(${rotation}deg)`,
                  transition: "transform 0.2s",
                  maxWidth: "100%",
                  maxHeight: "100%",
                }}
              />
            )}

            {isPDF && (
              <iframe
                src={`${document.fileUrl}#zoom=${zoom}`}
                className="w-full h-full min-h-[600px] border-0"
                title={document.title}
              />
            )}

            {isText && (
              <iframe
                src={document.fileUrl}
                className="w-full h-full min-h-[600px] border-0 bg-white"
                title={document.title}
              />
            )}

            {!isImage && !isPDF && !isText && (
              <div className="text-center space-y-4">
                <div className="text-gray-500">
                  <p className="text-lg font-medium">{t("previewNotAvailable")}</p>
                  <p className="text-sm">{t("downloadToView")}</p>
                </div>
                <Button onClick={handleDownload}>
                  <Download className="mr-2 h-4 w-4" />
                  {t("download")}
                </Button>
              </div>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

