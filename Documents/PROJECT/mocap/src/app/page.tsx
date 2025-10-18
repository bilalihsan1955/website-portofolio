import ARPoseScene from "@/components/ARPoseScene";

export default function Home() {
  return (
    <main className="min-h-screen p-6 sm:p-10">
      <h1 className="text-2xl font-semibold mb-4">Real-time AR Motion Capture</h1>
      <p className="text-sm mb-4">Izinkan kamera, lalu tekan tombol AR untuk masuk mode AR (perangkat mendukung WebXR). Di bawah ini juga ada tampilan 3D untuk desktop.</p>
      <ARPoseScene />
    </main>
  );
}
