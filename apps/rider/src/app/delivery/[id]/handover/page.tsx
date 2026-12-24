"use client";

import * as React from "react";
import { useParams, useRouter } from "next/navigation";
import { Camera, Eraser, ScanLine } from "lucide-react";
import { AlertPanel, Button, FieldLabel, TextInput } from "@hms/ui";
import { enqueueRiderAction } from "@/lib/offline-queue";

export default function RiderHandoverPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const drawingRef = React.useRef(false);

  const [recipientName, setRecipientName] = React.useState("");
  const [recipientPhone, setRecipientPhone] = React.useState("");
  const [scannedIds, setScannedIds] = React.useState("");
  const [photoName, setPhotoName] = React.useState<string>("");
  const [photoPreview, setPhotoPreview] = React.useState<string | null>(null);
  const [hasSignature, setHasSignature] = React.useState(false);
  const [typedFallback, setTypedFallback] = React.useState("");
  const [scanMsg, setScanMsg] = React.useState<string | null>(null);
  const [statusMsg, setStatusMsg] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);

  function getPoint(e: React.PointerEvent<HTMLCanvasElement>) {
    const rect = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - rect.left, y: e.clientY - rect.top };
  }

  function startDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    drawingRef.current = true;
    const { x, y } = getPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    ctx.strokeStyle = "#0A2463";
  }

  function moveDraw(e: React.PointerEvent<HTMLCanvasElement>) {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (!hasSignature) setHasSignature(true);
  }

  function endDraw() {
    drawingRef.current = false;
  }

  function clearSignature() {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasSignature(false);
  }

  function handlePhotoCapture(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoName(file.name);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(typeof reader.result === "string" ? reader.result : null);
    reader.readAsDataURL(file);
  }

  async function triggerBarcodeHint() {
    const hasDetector = typeof window !== "undefined" && "BarcodeDetector" in window;
    if (!hasDetector) {
      setScanMsg("Camera BarcodeDetector is unavailable on this browser — paste or type the package ID below.");
      return;
    }
    setScanMsg("Ready to scan: point your device scanner/camera at the HMS barcode label to append its ID.");
  }

  async function completeHandover(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);

    const signatureDataUrl = hasSignature && canvasRef.current
      ? canvasRef.current.toDataURL("image/png")
      : undefined;

    const payload = {
      recipientName,
      recipientPhone,
      signaturePath: signatureDataUrl,
      typedNameFallback: typedFallback || recipientName,
      photoPath: photoName || "offline-captured-photo.jpg",
      deliveredAt: new Date().toISOString(),
      clientEventId: crypto.randomUUID(),
      scannedPackageIds: scannedIds
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch(`/api/v1/rider/deliveries/${encodeURIComponent(id)}/pod`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.push("/today");
        return;
      }
      const data = await res.json().catch(() => ({}));
      setStatusMsg(data.error?.message ?? "Server rejected PoD.");
      setSaving(false);
    } catch {
      await enqueueRiderAction({
        id: payload.clientEventId,
        url: `/api/v1/rider/deliveries/${encodeURIComponent(id)}/pod`,
        method: "POST",
        body: payload,
        createdAt: Date.now(),
      });
      setStatusMsg("No signal: Proof of delivery saved on phone and will sync automatically.");
      setSaving(false);
    }
  }

  return (
    <div className="min-h-screen p-4 max-w-lg mx-auto">
      <h1 className="text-2xl font-bold text-[#0A2463]">Handover &amp; Proof of Delivery</h1>
      {statusMsg ? (
        <div className="mt-4">
          <AlertPanel tone="attention" title="Sync status">{statusMsg}</AlertPanel>
        </div>
      ) : null}

      <form onSubmit={completeHandover} className="mt-5 space-y-5 rounded-[8px] border border-[#D8DCE6] bg-white p-5">
        <div>
          <FieldLabel htmlFor="recName" required>Recipient full name</FieldLabel>
          <TextInput id="recName" value={recipientName} onChange={(e) => setRecipientName(e.target.value)} required />
        </div>

        <div>
          <FieldLabel htmlFor="recPhone" required>Recipient phone</FieldLabel>
          <TextInput id="recPhone" value={recipientPhone} onChange={(e) => setRecipientPhone(e.target.value)} placeholder="+233..." required />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <FieldLabel htmlFor="scanned" required>Scanned package IDs</FieldLabel>
            <button
              type="button"
              onClick={triggerBarcodeHint}
              className="inline-flex items-center gap-1 rounded-[6px] border border-[#0A2463]/20 bg-[#EEF2F8] px-2.5 py-1 text-xs font-semibold text-[#0A2463] cursor-pointer"
            >
              <ScanLine className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Scan barcode</span>
            </button>
          </div>
          <TextInput
            id="scanned"
            value={scannedIds}
            onChange={(e) => setScannedIds(e.target.value)}
            placeholder="Comma-separated package UUIDs"
            required
          />
          {scanMsg ? <p className="mt-1 text-xs text-[#56627A]">{scanMsg}</p> : null}
        </div>

        <div>
          <FieldLabel htmlFor="photoCapture" required>Handover photo (camera)</FieldLabel>
          <label
            htmlFor="photoCapture"
            className="flex min-h-[52px] items-center justify-center gap-2 rounded-[6px] border border-dashed border-[#0A2463]/40 bg-[#FAF7F0] px-4 text-sm font-semibold text-[#0A2463] cursor-pointer"
          >
            <Camera className="h-5 w-5" aria-hidden="true" />
            <span>{photoName ? `Captured: ${photoName}` : "Take handover photo"}</span>
          </label>
          <input
            id="photoCapture"
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handlePhotoCapture}
            className="sr-only"
          />
          {photoPreview ? (
            <img
              src={photoPreview}
              alt="Handover preview"
              className="mt-2 h-32 w-full rounded-[6px] object-cover border border-[#D8DCE6]"
            />
          ) : null}
        </div>

        <div>
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-semibold text-[#0E1A33]">Recipient signature</span>
            <button
              type="button"
              onClick={clearSignature}
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#56627A] hover:text-[#B3141F] cursor-pointer"
            >
              <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
          <canvas
            ref={canvasRef}
            width={420}
            height={140}
            onPointerDown={startDraw}
            onPointerMove={moveDraw}
            onPointerUp={endDraw}
            onPointerLeave={endDraw}
            className="w-full h-36 rounded-[6px] border border-[#0A2463]/30 bg-[#FAF7F0] touch-none cursor-crosshair"
            aria-label="Signature pad"
          />
        </div>

        <div>
          <FieldLabel htmlFor="sigFallback" hint="Required if recipient cannot sign on screen">
            Typed-name fallback
          </FieldLabel>
          <TextInput id="sigFallback" value={typedFallback} onChange={(e) => setTypedFallback(e.target.value)} placeholder="Type recipient name" />
        </div>

        <Button type="submit" variant="primary" size="rider" loading={saving}>
          Complete delivery
        </Button>
      </form>
    </div>
  );
}
