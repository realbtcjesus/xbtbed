"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, ImagePlus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { photoUrl } from "@/lib/photo-url";
import { addPhotoAction, deletePhotoAction, getUploadSignatureAction, movePhotoAction } from "./actions";

type Photo = { id: string; url: string };

const MAX_BYTES = 15 * 1024 * 1024;

async function uploadOne(listingId: string, file: File) {
  const sig = await getUploadSignatureAction(listingId);
  if (sig.mode === "cloudinary") {
    const body = new FormData();
    body.append("file", file);
    body.append("api_key", sig.apiKey);
    body.append("timestamp", String(sig.timestamp));
    body.append("folder", sig.folder);
    body.append("signature", sig.signature);
    const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloudName}/image/upload`, { method: "POST", body });
    if (!res.ok) throw new Error("Upload failed");
    const data = (await res.json()) as { secure_url: string; public_id: string; width: number; height: number };
    return addPhotoAction(listingId, { url: data.secure_url, publicId: data.public_id, width: data.width, height: data.height });
  }
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/dev-upload", { method: "POST", body });
  const data = (await res.json()) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error ?? "Upload failed");
  return addPhotoAction(listingId, { url: data.url });
}

export function PhotoManager({ listingId, photos }: { listingId: string; photos: Photo[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState<{ done: number; total: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setError(null);
    const list = [...files];
    const tooBig = list.filter((f) => f.size > MAX_BYTES);
    const ok = list.filter((f) => f.size <= MAX_BYTES && f.type.startsWith("image/"));
    if (tooBig.length) setError(`${tooBig.length} photo(s) were over 15 MB and were skipped.`);
    setUploading({ done: 0, total: ok.length });
    for (const [i, file] of ok.entries()) {
      try {
        const result = await uploadOne(listingId, file);
        if (result && "error" in result && result.error) setError(result.error);
      } catch {
        setError(`"${file.name}" didn't upload. Please try it again.`);
      }
      setUploading({ done: i + 1, total: ok.length });
    }
    setUploading(null);
    if (input.current) input.current.value = "";
    router.refresh();
  }

  function run(fn: () => Promise<unknown>) {
    startTransition(async () => {
      await fn();
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {photos.map((p, i) => (
          <figure key={p.id} className="group relative aspect-[4/3] overflow-hidden rounded-xl bg-muted">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(p.url, 400, 300)} alt={`Photo ${i + 1}`} className="size-full object-cover" />
            {i === 0 && (
              <span className="absolute left-2 top-2 rounded-full bg-background px-2.5 py-1 text-xs font-semibold shadow">
                Cover photo
              </span>
            )}
            <div className="absolute inset-x-0 bottom-0 flex justify-between gap-1 bg-gradient-to-t from-black/60 to-transparent p-2">
              <div className="flex gap-1">
                <IconButton label="Move left" disabled={i === 0 || isPending} onClick={() => run(() => movePhotoAction(p.id, "left"))}>
                  <ArrowLeft />
                </IconButton>
                <IconButton label="Move right" disabled={i === photos.length - 1 || isPending} onClick={() => run(() => movePhotoAction(p.id, "right"))}>
                  <ArrowRight />
                </IconButton>
                {i !== 0 && (
                  <IconButton label="Make cover photo" disabled={isPending} onClick={() => run(() => movePhotoAction(p.id, "cover"))}>
                    <Star />
                  </IconButton>
                )}
              </div>
              <IconButton
                label="Delete photo"
                disabled={isPending}
                onClick={() => {
                  if (confirm("Delete this photo?")) run(() => deletePhotoAction(p.id));
                }}
              >
                <Trash2 />
              </IconButton>
            </div>
          </figure>
        ))}

        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={!!uploading}
          className="flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed text-sm font-medium text-foreground/70 hover:border-foreground hover:text-foreground"
        >
          <ImagePlus className="size-7" />
          {uploading ? `Uploading ${uploading.done + 1 > uploading.total ? uploading.total : uploading.done + 1} of ${uploading.total}…` : "Add photos"}
        </button>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        hidden
        onChange={(e) => onFiles(e.target.files)}
        data-testid="photo-input"
      />
      {error && <p className="text-sm text-red-600">{error}</p>}
      <p className="text-sm text-foreground/60">
        Add at least 5 photos. The first one is the cover photo. Bright, wide shots of every room work best.
      </p>
    </div>
  );
}

function IconButton({ label, children, ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <Button type="button" variant="secondary" size="icon" aria-label={label} title={label} className="size-8 bg-white/90 disabled:opacity-30" {...props}>
      {children}
    </Button>
  );
}
