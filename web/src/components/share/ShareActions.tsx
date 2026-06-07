"use client";

import { useState } from "react";

type ShareActionsProps = {
  imageUrl: string;
  shareUrl: string;
  fileName: string;
  downloadLabel: string;
  downloadingLabel: string;
  copyLabel: string;
  copiedLabel: string;
};

export default function ShareActions({
  imageUrl,
  shareUrl,
  fileName,
  downloadLabel,
  downloadingLabel,
  copyLabel,
  copiedLabel,
}: ShareActionsProps) {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);

  const downloadCard = async () => {
    setDownloading(true);
    try {
      const response = await fetch(imageUrl);
      if (!response.ok) throw new Error("Card download failed");
      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } finally {
      setDownloading(false);
    }
  };

  const copyLink = async () => {
    await navigator.clipboard.writeText(shareUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <button
        type="button"
        onClick={downloadCard}
        disabled={downloading}
        className="min-h-14 rounded-card bg-ember px-8 text-sm font-semibold text-white outline-none transition-colors hover:bg-ember-deep focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember disabled:cursor-not-allowed disabled:bg-mist"
      >
        {downloading ? downloadingLabel : downloadLabel}
      </button>
      <button
        type="button"
        onClick={copyLink}
        className="min-h-14 rounded-card border border-hairline bg-white px-8 font-mono text-xs uppercase tracking-[0.14em] text-char outline-none transition-colors hover:border-ember hover:text-ember focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember"
      >
        {copied ? copiedLabel : copyLabel}
      </button>
    </div>
  );
}
