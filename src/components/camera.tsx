"use client";

import { Camera as CameraIcon } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { DeviceTop, Slots } from "./ui";

function cameraProblem(error: unknown) {
  const name = (error as DOMException)?.name;
  if (name === "NotAllowedError") return "Camera permission is blocked. Allow it from the icon in your browser's address bar, or upload a photo instead.";
  if (name === "NotFoundError") return "No camera was found on this device. Upload a photo instead.";
  if (name === "NotReadableError") return "Another app is using the camera. Close it and try again, or upload a photo.";
  return "The camera couldn't start. Upload a photo instead.";
}

/** The scanner itself: status lights, a screen, and a deck of controls. */
export function Handheld({ label, busy, deck, children }: { label: string; busy?: boolean; deck: ReactNode; children: ReactNode }) {
  return (
    <div className="device">
      <DeviceTop busy={busy}>{label}</DeviceTop>
      <div className="px-3 sm:px-4"><div className="screen">{children}</div></div>
      <div className="deck">{deck}</div>
    </div>
  );
}

/** Opens the camera on mount and always releases it on unmount. */
export function Camera({ onPhoto, onProblem, onClose }: { onPhoto: (photo: Blob) => void; onProblem: (message: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [live, setLive] = useState(false);
  const problem = useRef(onProblem);
  useEffect(() => { problem.current = onProblem; });

  useEffect(() => {
    let stream: MediaStream | undefined;
    let gone = false;
    (async () => {
      try {
        if (!navigator.mediaDevices) {
          return problem.current("Browsers only open the camera on a secure address (https or localhost). Upload a photo instead.");
        }
        const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1920 } } });
        if (gone) return opened.getTracks().forEach((t) => t.stop());
        stream = opened;
        video.current!.srcObject = opened;
        await video.current!.play();
      } catch (error) {
        if (!gone) problem.current(cameraProblem(error));
      }
    })();
    return () => { gone = true; stream?.getTracks().forEach((t) => t.stop()); };
  }, []);

  function capture() {
    const v = video.current!;
    const canvas = document.createElement("canvas");
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext("2d")!.drawImage(v, 0, 0);
    canvas.toBlob((blob) => (blob ? onPhoto(blob) : onProblem("The photo couldn't be captured. Try again.")), "image/jpeg", 0.92);
  }

  return (
    <Handheld label="Camera on" deck={<>
      <button type="button" className="btn justify-self-start" onClick={onClose}>Close</button>
      <button type="button" aria-label="Take photo" className="shutter" disabled={!live} onClick={capture}><CameraIcon size={32} aria-hidden /></button>
      <span className="justify-self-end"><Slots /></span>
    </>}>
      <div className="viewfinder frame place-items-center text-cream">
        <video ref={video} muted playsInline aria-label="Camera preview" onPlaying={() => setLive(true)} className="col-start-1 row-start-1 h-full w-full object-contain" />
        {!live && <p className="col-start-1 row-start-1 max-w-xs px-8 text-center">Waiting for the camera. Choose Allow if your browser asks.</p>}
      </div>
    </Handheld>
  );
}
