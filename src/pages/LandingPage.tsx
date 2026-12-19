import { Link } from 'react-router-dom';
import {
  Smartphone,
  Layers,
  Box,
  Download,
} from 'lucide-react';
import { ThemeToggle } from '../components/ui/ThemeToggle';
import hero from '../assets/hero.png';

const features = [
  {
    icon: Layers,
    title: 'Multi-frame canvas',
    body: 'Lay out a whole App Store gallery on one continuous canvas and export each frame in one go.',
  },
  {
    icon: Box,
    title: '3D device transform',
    body: 'Tilt, rotate, and scale iPhone, Android, tablet, and desktop mockups with real perspective.',
  },
  {
    icon: Download,
    title: 'Per-frame export',
    body: 'Export a single frame or the entire set at exact store resolutions, ready to upload.',
  },
];

export function LandingPage() {
  return (
    <div className="min-h-screen w-full overflow-y-auto bg-surface-primary text-content-secondary">
      {/* nav */}
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5">
        <div className="flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600">
            <Smartphone className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-content-primary">MockStudio</span>
        </div>
        <nav className="flex items-center gap-3 text-sm">
          <ThemeToggle />
          <Link
            to="/dashboard"
            className="rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-500"
          >
            Buka aplikasi
          </Link>
        </nav>
      </header>

      {/* hero */}
      <section className="mx-auto grid max-w-6xl items-center gap-10 px-6 py-16 md:grid-cols-2">
        <div>
          <h1 className="text-4xl font-bold leading-tight text-content-primary md:text-5xl">
            Visualisasi produk digital yang langsung terlihat profesional.
          </h1>
          <p className="mt-5 text-lg text-content-tertiary">
            MockStudio bantu indie dev &amp; agency bikin mockup device dan gallery
            screenshot siap unggah ke App Store dan Play Store — dalam hitungan menit.
          </p>
          <div className="mt-8 flex gap-3">
            <Link
              to="/dashboard"
              className="rounded-lg bg-indigo-600 px-6 py-3 font-semibold text-white hover:bg-indigo-500"
            >
              Mulai sekarang
            </Link>
            <a
              href="#features"
              className="rounded-lg border border-border-secondary px-6 py-3 font-medium text-content-secondary hover:bg-surface-tertiary"
            >
              Lihat fitur
            </a>
          </div>
          <p className="mt-4 text-sm text-content-tertiary">
            Gratis dan open source — tanpa akun, tanpa watermark, semua data tersimpan lokal.
          </p>
        </div>
        <div className="flex items-center justify-center rounded-2xl border border-border-primary bg-surface-secondary p-3 shadow-2xl">
          <img src={hero} alt="MockStudio editor preview" className="rounded-xl" />
        </div>
      </section>

      {/* features */}
      <section id="features" className="mx-auto max-w-6xl px-6 py-16">
        <div className="grid gap-6 md:grid-cols-3">
          {features.map((f) => (
            <div
              key={f.title}
              className="rounded-2xl border border-border-primary bg-surface-secondary p-6"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-600/20 text-indigo-400">
                <f.icon className="h-5 w-5" />
              </div>
              <h3 className="mt-4 font-semibold text-content-primary">{f.title}</h3>
              <p className="mt-2 text-sm text-content-tertiary">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {/* footer */}
      <footer className="border-t border-border-primary">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-8 text-sm text-content-tertiary">
          <span>© {new Date().getFullYear()} MockStudio</span>
          <span>Open source · MIT</span>
        </div>
      </footer>
    </div>
  );
}
