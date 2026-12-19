import { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  Smartphone,
  FolderOpen,
  LogOut,
  Plus,
  Trash2,
  ImageOff,
  Folder,
  Layers,
  Loader2,
  ArrowRight,
  Check,
} from 'lucide-react';
import { api, ApiRequestError } from '../lib/api';
import { Modal, ConfirmDialog } from '../components/ui/Modal';
import { ThemeToggle } from '../components/ui/ThemeToggle';

interface NavItem {
  to: string;
  label: string;
  icon: typeof FolderOpen;
  /** match only on exact path (used for the index route) */
  end?: boolean;
}

const USER_NAV: NavItem[] = [
  { to: '/dashboard', label: 'Dashboard', icon: FolderOpen, end: true },
  { to: '/projects', label: 'Project saya', icon: FolderOpen },
];

/**
 * Shared dashboard shell: sidebar + an <Outlet/> for the active section. Each
 * section is its own route (URL changes per section) while the app stays an SPA —
 * navigation is client-side, no full page reload.
 */
export function DashboardLayout() {
  return (
    <div className="relative flex min-h-screen w-screen bg-surface-primary text-content-secondary">
      {/* ambient background accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden">
        <div className="absolute -left-40 -top-40 h-96 w-96 rounded-full bg-indigo-600/10 blur-3xl" />
        <div className="absolute -bottom-40 right-0 h-96 w-96 rounded-full bg-violet-600/10 blur-3xl" />
      </div>

      {/* sidebar */}
      <aside className="relative z-10 flex w-60 flex-col border-r border-border-primary bg-surface-secondary p-4 backdrop-blur-xl">
        <Link to="/" className="mb-6 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/25">
            <Smartphone className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-semibold text-content-primary">MockStudio</span>
        </Link>

        <nav className="flex flex-1 flex-col gap-1">
          {USER_NAV.map((item) => (
            <NavItemLink key={item.to} item={item} />
          ))}
        </nav>

        <div className="mt-4 border-t border-border-primary pt-4">
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="min-w-0">
              <div className="truncate text-sm font-medium text-content-secondary">MockStudio</div>
              <div className="truncate text-xs text-content-tertiary">Local edition</div>
            </div>
            <Link
              to="/"
              title="Beranda"
              className="rounded-lg p-2 text-content-tertiary hover:bg-surface-tertiary hover:text-content-primary"
            >
              <LogOut className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </aside>

      {/* content — the matched section route renders here */}
      <main className="relative z-10 flex-1 overflow-y-auto p-8">
        <div className="mb-4 flex justify-end">
          <ThemeToggle />
        </div>
        <Outlet />
      </main>
    </div>
  );
}

function NavItemLink({ item }: { item: NavItem }) {
  const Icon = item.icon;
  return (
    <NavLink
      to={item.to}
      end={item.end}
      className={({ isActive }) =>
        `flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
          isActive
            ? 'bg-indigo-600/20 text-indigo-300'
            : 'text-content-tertiary hover:bg-surface-tertiary hover:text-content-primary'
        }`
      }
    >
      <Icon className="h-4 w-4" />
      {item.label}
    </NavLink>
  );
}

function SectionHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="mb-6">
      <h1 className="text-2xl font-bold text-content-primary">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-content-tertiary">{subtitle}</p>}
    </div>
  );
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`rounded-2xl border border-border-primary bg-surface-secondary p-5 ${className}`}>
      {children}
    </div>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="rounded-lg border border-red-900 bg-red-950/50 px-3 py-2 text-sm text-red-300">
      {message}
    </div>
  );
}

/* ---------- user sections ---------- */

export function OverviewSection() {
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [checklistDismissed, setChecklistDismissed] = useState(
    () => localStorage.getItem('mockstudio:checklist-dismissed') === '1',
  );

  useEffect(() => {
    api
      .get<{ projects: ProjectSummary[] }>('/projects')
      .then((res) => setProjects(res.projects))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const dismissChecklist = () => {
    localStorage.setItem('mockstudio:checklist-dismissed', '1');
    setChecklistDismissed(true);
  };

  const recentProjects = [...projects]
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
    .slice(0, 4);

  return (
    <>
      <SectionHeader
        title="Dashboard 👋"
        subtitle="Ringkasan project mockup kamu."
      />

      {/* stat cards */}
      <div className="grid gap-4 sm:grid-cols-2">
        <StatCard
          label="Project"
          value={loading ? '…' : projects.length}
          icon={FolderOpen}
          accent="from-emerald-500/20 to-teal-500/10 text-emerald-300"
        />
        <StatCard
          label="Total frame"
          value={loading ? '…' : projects.reduce((sum, p) => sum + p.frame_count, 0)}
          icon={Layers}
          accent="from-indigo-500/20 to-violet-500/10 text-indigo-300"
        />
      </div>

      {/* getting started checklist */}
      {!loading && projects.length === 0 && !checklistDismissed && (
        <Card className="mt-6">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-content-primary">Mulai di sini</h3>
            <button
              onClick={dismissChecklist}
              className="text-xs text-content-tertiary hover:text-content-secondary"
            >
              Tutup
            </button>
          </div>
          <ul className="mt-3 space-y-2">
            <ChecklistItem done={false} label="Buat project pertama" />
            <ChecklistItem done={false} label="Tambah device ke frame" />
            <ChecklistItem done={false} label="Export screenshot" />
          </ul>
        </Card>
      )}

      {/* recent projects */}
      {recentProjects.length > 0 && (
        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold text-content-primary">Project terbaru</h3>
            <Link to="/projects" className="flex items-center gap-1 text-xs text-indigo-400 hover:text-indigo-300">
              Lihat semua <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {recentProjects.map((p) => (
              <Link
                key={p.id}
                to={`/app/${p.id}`}
                className="rounded-xl border border-border-primary bg-surface-secondary p-4 transition hover:border-border-secondary hover:bg-surface-tertiary"
              >
                <div className="flex items-center gap-2">
                  <Folder className="h-5 w-5 text-indigo-400" />
                  <span className="truncate text-sm font-medium text-content-primary">{p.name}</span>
                </div>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-content-tertiary">
                  <Layers className="h-3 w-3" />
                  {p.frame_count} frame
                  <span className="opacity-50">·</span>
                  {timeAgo(p.updated_at)}
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* quick actions */}
      <div className="mt-6 flex gap-3">
        <Link
          to="/projects"
          className="flex items-center gap-2 rounded-lg border border-border-secondary px-4 py-2.5 text-sm font-medium text-content-secondary hover:bg-surface-tertiary"
        >
          <FolderOpen className="h-4 w-4" />
          Lihat semua project
        </Link>
        <Link
          to="/app"
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Editor baru
        </Link>
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  icon: Icon,
  accent = 'from-neutral-500/20 to-neutral-500/5 text-content-secondary',
}: {
  label: string;
  value: string | number;
  icon?: typeof FolderOpen;
  accent?: string;
}) {
  return (
    <Card className="relative overflow-hidden">
      {Icon && (
        <div
          className={`absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${accent}`}
        >
          {Icon({ className: 'h-5 w-5' }) as React.ReactNode}
        </div>
      )}
      <div className="text-sm text-content-tertiary">{label}</div>
      <div className="mt-2 text-3xl font-bold text-content-primary">{value}</div>
    </Card>
  );
}

function ChecklistItem({ done, label }: { done: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <div
        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
          done ? 'border-emerald-500 bg-emerald-500/20 text-emerald-400' : 'border-border-secondary text-transparent'
        }`}
      >
        <Check className="h-3 w-3" />
      </div>
      <span className={done ? 'text-content-tertiary line-through' : 'text-content-secondary'}>{label}</span>
    </li>
  );
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Baru saja';
  if (mins < 60) return `${mins} menit lalu`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;
  return new Date(dateStr).toLocaleDateString('id-ID');
}

interface ProjectSummary {
  id: number;
  name: string;
  thumbnail_url: string | null;
  frame_count: number;
  updated_at: string;
}

/** Shape of a device inside a loaded document — only the fields the preview needs. */
interface DocDevice {
  id: string;
  type: string;
  screenshot: string | null;
}
interface DocFrame {
  id: string;
  background: { type: string; value: string };
  devices: DocDevice[];
}
interface ProjectDetail {
  id: number;
  name: string;
  document: { frames: DocFrame[] };
  updated_at: string;
}

export function ProjectsSection() {
  const navigate = useNavigate();
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // modal state
  const [createOpen, setCreateOpen] = useState(false);
  const [toDelete, setToDelete] = useState<ProjectSummary | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      const res = await api.get<{ projects: ProjectSummary[] }>('/projects');
      setProjects(res.projects);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Gagal memuat project');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const confirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    setError(null);
    try {
      await api.del(`/projects/${toDelete.id}`);
      setProjects((prev) => prev.filter((p) => p.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Gagal menghapus project');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-content-primary">Project saya</h1>
          <p className="mt-1 text-sm text-content-tertiary">
            Setiap project adalah folder berisi frame mockup kamu.
          </p>
        </div>
        <button
          onClick={() => setCreateOpen(true)}
          className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Project baru
        </button>
      </div>

      {error && (
        <div className="mb-4">
          <ErrorBanner message={error} />
        </div>
      )}

      {loading ? (
        <Card>
          <p className="text-sm text-content-tertiary">Memuat…</p>
        </Card>
      ) : projects.length === 0 ? (
        <Card>
          <p className="text-sm text-content-tertiary">
            Belum ada project. Klik “Project baru” untuk membuat folder mockup pertama kamu.
          </p>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => (
            <FolderCard
              key={p.id}
              project={p}
              onOpen={() => setOpenId(p.id)}
              onDelete={() => setToDelete(p)}
            />
          ))}
        </div>
      )}

      <CreateProjectModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={(id) => navigate(`/app/${id}`)}
      />

      <FolderDetailModal
        projectId={openId}
        onClose={() => setOpenId(null)}
        onOpenEditor={(id) => navigate(`/app/${id}`)}
      />

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus project?"
        message={`Folder "${toDelete?.name ?? ''}" beserta semua frame di dalamnya akan dihapus permanen. Tindakan ini tidak bisa dibatalkan.`}
        confirmLabel="Hapus"
        destructive
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setToDelete(null)}
      />
    </>
  );
}

/** A project rendered as a storage folder: icon, name, frame count, date. */
function FolderCard({
  project,
  onOpen,
  onDelete,
}: {
  project: ProjectSummary;
  onOpen: () => void;
  onDelete: () => void;
}) {
  return (
    <div className="group flex items-center gap-3 rounded-2xl border border-border-primary bg-surface-secondary p-4 transition">
      <button onClick={onOpen} className="flex min-w-0 flex-1 items-center gap-3 text-left">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500/20 to-violet-500/10 text-indigo-300">
          <Folder className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <div className="truncate text-sm font-medium text-content-primary">
            {project.name}
          </div>
          <div className="mt-0.5 flex items-center gap-1.5 text-xs text-content-tertiary">
            <Layers className="h-3 w-3" />
            {project.frame_count} frame
            <span className="text-content-tertiary opacity-50">·</span>
            {new Date(project.updated_at).toLocaleDateString()}
          </div>
        </div>
      </button>
      <button
        onClick={onDelete}
        title="Hapus"
        className="shrink-0 rounded-lg p-2 text-content-tertiary transition hover:bg-surface-tertiary hover:text-red-400"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </div>
  );
}

/** Modal that collects a folder name before creating an empty project. */
function CreateProjectModal({
  open,
  onClose,
  onCreated,
}: {
  open: boolean;
  onClose: () => void;
  onCreated: (id: number) => void;
}) {
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // reset fields whenever the modal is (re)opened
  useEffect(() => {
    if (open) {
      setName('');
      setError(null);
      setBusy(false);
    }
  }, [open]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Nama folder tidak boleh kosong');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      // A blank one-frame document — same default the editor starts with.
      const document = {
        frames: [
          {
            id: Math.random().toString(36).slice(2, 10),
            background: { type: 'solid', value: '#4f46e5' },
            texts: [],
            devices: [],
          },
        ],
        canvas: { presetName: 'App Store', width: 1290, height: 2796 },
        activeFrameId: '',
      };
      document.activeFrameId = document.frames[0].id;
      const res = await api.post<{ project: { id: number } }>('/projects', {
        name: trimmed,
        document,
      });
      onCreated(res.project.id);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Gagal membuat project');
      setBusy(false);
    }
  };

  return (
    <Modal open={open} onClose={busy ? () => {} : onClose} title="Project baru" hideClose={busy}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block">
          <span className="mb-1 block text-xs font-medium text-content-tertiary">Nama folder</span>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="mis. Kampanye App Store"
            disabled={busy}
            className="w-full rounded-lg border border-border-secondary bg-surface-secondary px-3 py-2 text-sm text-content-secondary placeholder:text-content-tertiary focus:border-indigo-500 focus:outline-none disabled:opacity-50"
          />
        </label>

        {error && <ErrorBanner message={error} />}

        <div className="flex justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-border-secondary px-4 py-2 text-sm font-medium text-content-secondary transition hover:bg-surface-tertiary disabled:opacity-50"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Buat & buka editor
          </button>
        </div>
      </form>
    </Modal>
  );
}

/** Modal that loads a project and previews each frame with its device screenshots. */
function FolderDetailModal({
  projectId,
  onClose,
  onOpenEditor,
}: {
  projectId: number | null;
  onClose: () => void;
  onOpenEditor: (id: number) => void;
}) {
  const [detail, setDetail] = useState<ProjectDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (projectId == null) {
      setDetail(null);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setDetail(null);
    api
      .get<{ project: ProjectDetail }>(`/projects/${projectId}`)
      .then((res) => {
        if (!cancelled) setDetail(res.project);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof ApiRequestError ? err.message : 'Gagal memuat isi folder');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const frames = detail?.document.frames ?? [];

  return (
    <Modal
      open={projectId !== null}
      onClose={onClose}
      title={detail?.name ?? 'Isi folder'}
      subtitle={detail ? `${frames.length} frame` : undefined}
      maxWidth="max-w-2xl"
    >
      {loading ? (
        <div className="flex items-center justify-center py-10 text-content-tertiary">
          <Loader2 className="h-6 w-6 animate-spin" />
        </div>
      ) : error ? (
        <ErrorBanner message={error} />
      ) : (
        <>
          <div className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-y-auto pr-1 sm:grid-cols-3">
            {frames.map((frame, i) => (
              <FramePreview key={frame.id} frame={frame} index={i} />
            ))}
          </div>
          {projectId !== null && (
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => onOpenEditor(projectId)}
                className="flex items-center gap-2 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
              >
                Buka editor
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          )}
        </>
      )}
    </Modal>
  );
}

/** A single frame thumbnail: background wash plus each device's screenshot (if any). */
function FramePreview({ frame, index }: { frame: DocFrame; index: number }) {
  const shots = frame.devices.map((d) => d.screenshot).filter(Boolean) as string[];
  return (
    <div className="overflow-hidden rounded-xl border border-border-primary">
      <div
        className="flex aspect-[9/16] items-center justify-center gap-1 p-2"
        style={{ background: frame.background.value }}
      >
        {shots.length === 0 ? (
          <div className="flex flex-col items-center gap-1 text-white/60">
            <ImageOff className="h-5 w-5" />
            <span className="text-[10px]">Kosong</span>
          </div>
        ) : (
          shots.slice(0, 3).map((src, i) => (
            <img
              key={i}
              src={src}
              alt=""
              className="h-full min-w-0 flex-1 rounded-md object-cover shadow-lg"
            />
          ))
        )}
      </div>
      <div className="truncate bg-surface-secondary px-2 py-1.5 text-[11px] text-content-tertiary">
        Frame {index + 1}
      </div>
    </div>
  );
}
