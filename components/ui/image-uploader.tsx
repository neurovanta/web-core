"use client";

import { useState, useCallback, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import { Upload, X, Loader2, Moon, Sun } from "lucide-react";
import Image from "next/image";
import { cn } from "@/lib/utils";
import { Button } from "./button";

interface ImageUploaderProps {
  value?: string;
  onChange: (url: string, imageData?: File) => void;
  className?: string;
  deleteAfterUpload?: boolean;
  isLogo?: boolean;
  // icons / illustrations: show the whole image (object-contain) instead of cropping it
  contain?: boolean;
  multiple?: boolean;
  recommendedDimension?: string;
  // logo/icon preview background: "light" (colour/dark marks) or "dark" (white marks); defaults to dark for isLogo, light otherwise
  previewBg?: "dark" | "light";
}

export function ImageUploader({ value, onChange, className, deleteAfterUpload = false, isLogo = false, contain = false, multiple = false, recommendedDimension, previewBg}: ImageUploaderProps) {
  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [localImageUrl, setLocalImageUrl] = useState<string | null>(null);
  const [isUploadComplete, setIsUploadComplete] = useState(false);
  // logo/icon preview background: follows previewBg until the corner button flips it
  const [previewOverride, setPreviewOverride] = useState<boolean | null>(null);
  const lightPreview = previewOverride ?? (previewBg ? previewBg === "light" : !isLogo);
  const showBgToggle = isLogo || contain;

  useEffect(() => {
    setIsUploadComplete(!!value);
  }, [value]);

  const onDrop = useCallback(
    async (acceptedFiles: File[]) => {
      const file = acceptedFiles[0];
      if (!file) return;

      try {
        setIsUploading(true);
        setError(null);
        setIsUploadComplete(false);

        if (multiple) {
          const formData = new FormData();
          acceptedFiles.forEach((file) => {
            formData.append("files", file); // same key for all files
          });
          formData.append("fileType", "image");
          const response = await fetch("/api/admin/upload-multiple", {
            method: "POST",
            body: formData,
          });

          if (response.status !== 200) {
            alert("Upload failed");
            return;
          }

          const data = await response.json();
          // You get back an array of URLs
          if (Array.isArray(data.urls)) {
            data.urls.forEach((url: string, index: number) => {
              onChange(url, acceptedFiles[index]); // optional second arg
            });
          }

        } else {
          const formData = new FormData();
          formData.append("file", file);
          formData.append("fileType", "image");
          const response = await fetch("/api/admin/upload", {
            method: "POST",
            body: formData,
          });

          if (response.status !== 200) {
            setLocalImageUrl(null);
            alert("Upload failed");
            return;
          }

          const data = await response.json();
          setLocalImageUrl(data.url);
          onChange(data.url, file);
          setIsUploadComplete(true);
        }


        if (deleteAfterUpload) {
          setLocalImageUrl(null);
          setIsUploadComplete(false);
        }
      } catch (err) {
        setLocalImageUrl(null);
        setError(err instanceof Error ? err.message : "Failed to upload image");
      } finally {
        setIsUploading(false);
      }
    },
    [onChange]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      "image/*": [".png", ".jpg", ".jpeg", ".gif", ".svg"],
    },
    maxFiles: multiple ? undefined : 1,
    multiple: multiple,
  });

  const removeImage = async () => {
    if (!displayUrl) return;

    const response = await fetch("/api/admin/delete-image", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ url: displayUrl }),
    });

    if (response.ok) {
      setLocalImageUrl(null);
      setIsUploadComplete(false);
      onChange("", undefined);
      alert("Image deleted successfully")
    }else{
      setLocalImageUrl(null);
      setIsUploadComplete(false);
      onChange("", undefined);
    }
  };

  const displayUrl = localImageUrl || value;

  return (
    <div className={cn("space-y-4 w-full", className)}>
      {displayUrl && isUploadComplete ? (
        <div
          className={cn(
            "relative w-full aspect-[4/3] overflow-hidden rounded-lg border border-black/20",
            isLogo ? "max-w-[100px] h-[100px]" : "max-w-[300px]",
            showBgToggle &&
              cn(
                "bg-[length:16px_16px] bg-[position:0_0,8px_8px] transition-colors",
                lightPreview
                  ? "[background-color:#fff] [background-image:linear-gradient(45deg,#ececec_25%,transparent_25%,transparent_75%,#ececec_75%),linear-gradient(45deg,#ececec_25%,transparent_25%,transparent_75%,#ececec_75%)]"
                  : "border-black/40 [background-color:#1a1a1a] [background-image:linear-gradient(45deg,#262626_25%,transparent_25%,transparent_75%,#262626_75%),linear-gradient(45deg,#262626_25%,transparent_25%,transparent_75%,#262626_75%)]",
              ),
          )}
        >
          <Image src={value ? value : displayUrl} alt="Uploaded image" className={isLogo ? "object-contain p-2" : contain ? "object-contain p-6" : "object-cover"} fill />
          {showBgToggle && (
            <button
              type="button"
              onClick={() => setPreviewOverride(!lightPreview)}
              aria-label={lightPreview ? "Preview on dark background" : "Preview on light background"}
              title={lightPreview ? "Dark background" : "Light background"}
              className="absolute bottom-2 left-2 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/95 text-secondary/70 shadow-md ring-1 ring-black/10 transition-colors hover:bg-secondary hover:text-white"
            >
              {lightPreview ? <Moon className="h-3.5 w-3.5" /> : <Sun className="h-3.5 w-3.5" />}
            </button>
          )}
          <Button
            type="button"
            variant="destructive"
            size="icon"
            className="absolute right-2 top-2 bg-red-500"
            onClick={removeImage}
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      ) : (
        <div
          {...getRootProps()}
          className={cn(
            "border-2 border-dashed rounded-lg p-8 transition-colors hover:border-gray-400",
            "flex flex-col items-center justify-center gap-2 cursor-pointer",
            isDragActive && "border-blue-500 bg-blue-50",
            isUploading && "pointer-events-none opacity-60"
          )}
        >
          <input {...getInputProps()} />
          {isUploading ? (
            <>
              <Loader2 className="h-10 w-10 animate-spin text-gray-400" />
              <p className=" text-gray-600">Uploading...</p>
            </>
          ) : (
            <>
              <Upload className="h-10 w-10 text-gray-400" />
              <p className="text-gray-600">
                {isDragActive ? "Drop the image here" : "Drag & drop an image here, or click to select"}
              </p>
              {recommendedDimension && (
                <p className="text-center text-xs text-gray-500">
                  {recommendedDimension}
                </p>
              )}
            </>
          )}
        </div>
      )}
      {error && <p className="text-sm text-red-500">{error}</p>}
    </div>
  );
}
