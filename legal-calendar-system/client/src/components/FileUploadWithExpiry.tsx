import { useState, useRef } from "react";
import { useTranslation } from "react-i18next";
import { Upload, X, File, Image as ImageIcon, FileText, CheckCircle, AlertCircle, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export interface FileWithExpiry {
  file: File;
  expiryDate?: string;
}

interface FileUploadWithExpiryProps {
  label: string;
  name: string;
  required?: boolean;
  multiple?: boolean;
  accept?: string;
  maxSize?: number; // in MB
  onChange?: (files: FileWithExpiry[]) => void;
  value?: FileWithExpiry[];
  showExpiryDate?: boolean; // Whether to show expiry date field
}

export default function FileUploadWithExpiry({
  label,
  name,
  required = false,
  multiple = false,
  accept = ".pdf,.jpg,.jpeg,.png,.doc,.docx",
  maxSize = 5,
  onChange,
  value = [],
  showExpiryDate = true,
}: FileUploadWithExpiryProps) {
  const { t } = useTranslation();
  const [files, setFiles] = useState<FileWithExpiry[]>(value);
  const [dragActive, setDragActive] = useState(false);
  const [errors, setErrors] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFile = (file: File): string | null => {
    // Check file size
    const fileSizeMB = file.size / (1024 * 1024);
    if (fileSizeMB > maxSize) {
      return t("fileTooLarge", { maxSize });
    }

    // Check file type
    const fileExtension = "." + file.name.split(".").pop()?.toLowerCase();
    const acceptedTypes = accept.split(",").map((type) => type.trim());
    if (!acceptedTypes.includes(fileExtension)) {
      return t("invalidFileType");
    }

    return null;
  };

  const handleFiles = (newFiles: FileList | null) => {
    if (!newFiles) return;

    const fileArray = Array.from(newFiles);
    const validFiles: FileWithExpiry[] = [];
    const newErrors: string[] = [];

    fileArray.forEach((file) => {
      const error = validateFile(file);
      if (error) {
        newErrors.push(`${file.name}: ${error}`);
      } else {
        validFiles.push({ file, expiryDate: undefined });
      }
    });

    setErrors(newErrors);

    if (validFiles.length > 0) {
      const updatedFiles = multiple ? [...files, ...validFiles] : validFiles;
      setFiles(updatedFiles);
      onChange?.(updatedFiles);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const removeFile = (index: number) => {
    const updatedFiles = files.filter((_, i) => i !== index);
    setFiles(updatedFiles);
    onChange?.(updatedFiles);
  };

  const updateExpiryDate = (index: number, expiryDate: string) => {
    const updatedFiles = files.map((fileWithExpiry, i) =>
      i === index ? { ...fileWithExpiry, expiryDate } : fileWithExpiry
    );
    setFiles(updatedFiles);
    onChange?.(updatedFiles);
  };

  const getFileIcon = (fileName: string) => {
    const extension = fileName.split(".").pop()?.toLowerCase();
    if (["jpg", "jpeg", "png", "gif"].includes(extension || "")) {
      return <ImageIcon className="w-5 h-5 text-blue-500" />;
    } else if (["pdf"].includes(extension || "")) {
      return <FileText className="w-5 h-5 text-red-500" />;
    } else {
      return <File className="w-5 h-5 text-gray-500" />;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes < 1024) return bytes + " B";
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + " KB";
    return (bytes / (1024 * 1024)).toFixed(1) + " MB";
  };

  return (
    <div className="space-y-2">
      <label className="block text-sm font-medium text-gray-700">
        {label}
        {required && <span className="text-red-500 ml-1">*</span>}
      </label>

      {/* Upload Area */}
      <div
        className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
          dragActive
            ? "border-blue-500 bg-blue-50"
            : "border-gray-300 hover:border-gray-400"
        }`}
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
      >
        <input
          ref={inputRef}
          type="file"
          name={name}
          multiple={multiple}
          accept={accept}
          onChange={handleChange}
          className="hidden"
        />

        <div className="text-center">
          <Upload className="mx-auto h-12 w-12 text-gray-400" />
          <div className="mt-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-blue-600 hover:text-blue-700 font-medium"
            >
              {t("clickToSelect")}
            </button>
            <span className="text-gray-600"> {t("orDragDrop")}</span>
          </div>
          <p className="text-xs text-gray-500 mt-1">
            {accept} ({t("maxSize")}: {maxSize}MB)
          </p>
        </div>
      </div>

      {/* Error Messages */}
      {errors.length > 0 && (
        <div className="space-y-1">
          {errors.map((error, index) => (
            <div key={index} className="flex items-start text-sm text-red-600">
              <AlertCircle className="w-4 h-4 mr-2 mt-0.5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          ))}
        </div>
      )}

      {/* Uploaded Files List with Expiry Date */}
      {files.length > 0 && (
        <div className="space-y-3">
          {files.map((fileWithExpiry, index) => (
            <div
              key={index}
              className="p-3 bg-gray-50 rounded-lg border border-gray-200 space-y-2"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 flex-1 min-w-0">
                  {getFileIcon(fileWithExpiry.file.name)}
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {fileWithExpiry.file.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(fileWithExpiry.file.size)}
                    </p>
                  </div>
                  <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />
                </div>
                <button
                  type="button"
                  onClick={() => removeFile(index)}
                  className="ml-3 p-1 hover:bg-gray-200 rounded-full transition-colors"
                >
                  <X className="w-4 h-4 text-gray-500" />
                </button>
              </div>

              {/* Expiry Date Input */}
              {showExpiryDate && (
                <div className="flex items-center gap-2 pl-8">
                  <Calendar className="w-4 h-4 text-gray-500" />
                  <Label htmlFor={`expiry-${index}`} className="text-xs text-gray-600">
                    {t("expiryDate")}:
                  </Label>
                  <Input
                    id={`expiry-${index}`}
                    type="date"
                    value={fileWithExpiry.expiryDate || ""}
                    onChange={(e) => updateExpiryDate(index, e.target.value)}
                    className="h-8 text-xs flex-1"
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
