// Halaman Project (Tahap 2 langkah 3, v1.2 langkah 5): project
// dari API, bukan mock.
//
// - Daftar project di workspace aktif (GET /projects?workspace_id=...),
//   progres dari taskCount/completedTaskCount yang dibawa list.
// - Buat project (POST /projects): nama, deskripsi, deadline, jenis
//   project (Individu/Tim). Saklar "Rekomendasi Template" On membuka
//   pemilih template dari database: saran template sistem bidang
//   usaha workspace (GET /industries/:id/project-suggestions, isinya
//   template sistem) digabung template workspace
//   (GET /workspaces/:id/project-templates), lengkap dengan
//   pratinjau tugasnya. Project dibuat langsung terisi tugas
//   template (project_template_id + apply_task_template). Off =
//   project kosong. Bidang usaha project ikut workspace bila tidak
//   diisi (backend, §13.2).
// - "Lihat Detail" membuka halaman Detail Project (langkah 3),
//   bukan modal lagi.
// - Hapus project (DELETE /projects/:id).
// - Tombol buat/hapus hanya untuk OWNER/MANAGER (project.create dan
//   project.delete hanya dimiliki dua role itu di seed backend).
import { useEffect, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';
import type { ProjectKind } from '../interfaces/types';
import api, {
  pesanErrorApi,
  type Project,
  type TemplateTasksPreview,
  type Workspace,
} from '../utils/api';
import { Modal } from '../components/ui/Modal';
import { ProgressBar } from '../components/ui/ProgressBar';
import {
  btnBlueClass,
  btnClass,
  btnRedClass,
  btnYellowClass,
  cardClass,
  fieldClass,
  fieldLabelClass,
  grid2Class,
  inputClass,
  mutedClass,
  rowClass,
  sectionTitleClass,
  stackClass,
} from '../components/ui/UiClasses';

/** Satu pilihan di pemilih template (saran sistem + template workspace). */
interface TemplateOption {
  id: string;
  name: string;
  description: string | null;
  isSystem: boolean;
}

/** Ubah tanggal input date (YYYY-MM-DD) jadi ISO datetime untuk backend. */
function toIsoDatetime(date: string): string {
  return `${date}T00:00:00.000Z`;
}

export function ProjectsPage({
  activeWorkspace,
  canManageProjects,
  onOpenProject,
}: {
  activeWorkspace: Workspace | null;
  canManageProjects: boolean;
  onOpenProject: (id: string) => void;
}) {
  const workspaceId = activeWorkspace?.id ?? null;
  const industryId = activeWorkspace?.industry?.id ?? null;

  const [projects, setProjects] = useState<Project[]>([]);
  // Id workspace yang daftarnya sedang tampil; dipakai menurunkan status
  // loading (tanpa setState sinkron di dalam effect).
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const loading = workspaceId !== null && loadedFor !== workspaceId;

  const [notice, setNotice] = useState<string | null>(null);

  // Form buat project.
  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [deadline, setDeadline] = useState('');
  const [kind, setKind] = useState<ProjectKind>('INDIVIDUAL');
  // Saklar rekomendasi template: On membuka pemilih template dari
  // database; Off berarti project dibuat kosong.
  const [recommendTemplate, setRecommendTemplate] = useState(false);
  const [templates, setTemplates] = useState<TemplateOption[]>([]);
  const [templatesFor, setTemplatesFor] = useState<string | null>(null);
  const [templatesError, setTemplatesError] = useState<string | null>(null);
  const [selectedTemplateId, setSelectedTemplateId] = useState('');
  const [preview, setPreview] = useState<TemplateTasksPreview | null>(null);
  const [previewFor, setPreviewFor] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const templatesLoading =
    recommendTemplate &&
    workspaceId !== null &&
    templatesFor !== workspaceId;
  const previewLoading =
    selectedTemplateId !== '' && previewFor !== selectedTemplateId;

  // Hapus project.
  const [deleting, setDeleting] = useState<Project | null>(null);
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  useEffect(() => {
    if (!workspaceId) {
      return;
    }
    let cancelled = false;
    api
      .listProjects(workspaceId)
      .then((items) => {
        if (!cancelled) {
          setProjects(items);
          setLoadError(null);
          setLoadedFor(workspaceId);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(pesanErrorApi(err));
          setLoadedFor(workspaceId);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [workspaceId, reloadCount]);

  // Muat pilihan template saat saklar dinyalakan (sekali per workspace).
  useEffect(() => {
    if (!showForm || !recommendTemplate || !workspaceId) {
      return;
    }
    if (templatesFor === workspaceId) {
      return;
    }
    let cancelled = false;
    Promise.all([
      industryId ? api.getProjectSuggestions(industryId) : Promise.resolve([]),
      api.listProjectTemplates(workspaceId),
    ])
      .then(([suggestions, workspaceTemplates]) => {
        if (cancelled) return;
        const merged = new Map<string, TemplateOption>();
        for (const s of suggestions) {
          merged.set(s.id, {
            id: s.id,
            name: s.name,
            description: s.description,
            isSystem: true,
          });
        }
        for (const t of workspaceTemplates) {
          if (!merged.has(t.id)) {
            merged.set(t.id, {
              id: t.id,
              name: t.name,
              description: t.description,
              isSystem: t.is_system,
            });
          }
        }
        const options = [...merged.values()];
        setTemplates(options);
        setTemplatesError(null);
        setSelectedTemplateId(options[0]?.id ?? '');
        setTemplatesFor(workspaceId);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setTemplatesError(pesanErrorApi(err));
        setTemplates([]);
        setTemplatesFor(workspaceId);
      });
    return () => {
      cancelled = true;
    };
  }, [showForm, recommendTemplate, workspaceId, industryId, templatesFor]);

  // Pratinjau tugas template terpilih.
  useEffect(() => {
    if (!selectedTemplateId || previewFor === selectedTemplateId) {
      return;
    }
    let cancelled = false;
    api
      .getTemplateTasksPreview(selectedTemplateId)
      .then((result) => {
        if (cancelled) return;
        setPreview(result);
        setPreviewFor(selectedTemplateId);
      })
      .catch(() => {
        if (cancelled) return;
        setPreview(null);
        setPreviewFor(selectedTemplateId);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedTemplateId, previewFor]);

  const openForm = () => {
    setName('');
    setDescription('');
    setDeadline('');
    setKind('INDIVIDUAL');
    setRecommendTemplate(false);
    setSelectedTemplateId('');
    setPreview(null);
    setPreviewFor(null);
    setCreateError(null);
    setShowForm(true);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!workspaceId || !name.trim() || creating) {
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const useTemplate = recommendTemplate && selectedTemplateId !== '';
      const created = await api.createProject({
        workspace_id: workspaceId,
        name: name.trim(),
        description: description.trim() || undefined,
        deadline: deadline ? toIsoDatetime(deadline) : undefined,
        kind,
        ...(useTemplate
          ? {
              project_template_id: selectedTemplateId,
              apply_task_template: true,
            }
          : {}),
      });
      setProjects((prev) => [
        {
          ...created,
          taskCount: created.createdTasks,
          completedTaskCount: 0,
        },
        ...prev,
      ]);
      setNotice(
        created.createdTasks > 0
          ? `Project dibuat dengan ${created.createdTasks} tugas dari template.`
          : 'Project dibuat.',
      );
      setShowForm(false);
    } catch (err: unknown) {
      setCreateError(pesanErrorApi(err));
    } finally {
      setCreating(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleting || deleteBusy) {
      return;
    }
    setDeleteBusy(true);
    setDeleteError(null);
    try {
      await api.deleteProject(deleting.id);
      setProjects((prev) => prev.filter((p) => p.id !== deleting.id));
      setNotice(`Project "${deleting.name}" dihapus.`);
      setDeleting(null);
    } catch (err: unknown) {
      setDeleteError(pesanErrorApi(err));
    } finally {
      setDeleteBusy(false);
    }
  };

  return (
    <div className={stackClass}>
      <div className={rowClass}>
        {canManageProjects && workspaceId && (
          <button type="button" className={btnYellowClass} onClick={openForm}>
            + Buat Project
          </button>
        )}
      </div>

      {notice && (
        <p className={mutedClass} role="status">
          {notice}
        </p>
      )}

      {workspaceId === null ? (
        <p className={mutedClass}>
          Pilih workspace aktif dulu di halaman Workspace untuk melihat
          project-projectnya.
        </p>
      ) : loading ? (
        <p className={mutedClass}>Memuat project...</p>
      ) : loadError ? (
        <div className={cardClass}>
          <p className="text-mk-red font-bold">{loadError}</p>
          <span>
            <button
              type="button"
              className={btnClass}
              onClick={() => {
                setLoadedFor(null);
                setReloadCount((c) => c + 1);
              }}
            >
              Coba lagi
            </button>
          </span>
        </div>
      ) : projects.length === 0 ? (
        <p className={mutedClass}>
          Belum ada project di workspace ini.
          {canManageProjects
            ? ' Buat project pertamamu dengan tombol di atas.'
            : ''}
        </p>
      ) : (
        <div className={grid2Class}>
          {projects.map((p) => {
            const pct =
              p.taskCount === 0
                ? 0
                : Math.round((p.completedTaskCount / p.taskCount) * 100);
            return (
              <div className={cardClass} key={p.id}>
                <div className={`${rowClass} justify-between`}>
                  <h3 className={`${sectionTitleClass} m-0`}>{p.name}</h3>
                  {canManageProjects && (
                    <button
                      type="button"
                      className={btnRedClass}
                      onClick={() => setDeleting(p)}
                    >
                      Hapus
                    </button>
                  )}
                </div>
                <p className={mutedClass}>{p.description ?? 'Tanpa deskripsi'}</p>
                <p className={mutedClass}>
                  {p.kind === 'TEAM' ? 'Project Tim' : 'Project Individu'} ·
                  Deadline: {p.deadline ? p.deadline.slice(0, 10) : 'Tanpa deadline'} ·{' '}
                  {p.completedTaskCount}/{p.taskCount} task selesai
                </p>
                <ProgressBar percent={pct} barClass="bg-mk-green" />
                <span>
                  <button
                    type="button"
                    className={btnBlueClass}
                    onClick={() => onOpenProject(p.id)}
                  >
                    Lihat Detail
                  </button>
                </span>
              </div>
            );
          })}
        </div>
      )}

      {showForm && (
        <Modal title="Buat Project Baru" onClose={() => setShowForm(false)}>
          <form onSubmit={submit} className="flex flex-col gap-3">
            <label className={fieldClass}>
              <span className={fieldLabelClass}>Nama Project</span>
              <input
                className={inputClass}
                value={name}
                maxLength={150}
                placeholder="Contoh: Sistem Perpustakaan"
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setName(e.target.value)
                }
              />
            </label>
            <label className={fieldClass}>
              <span className={fieldLabelClass}>Deskripsi</span>
              <textarea
                className={inputClass}
                value={description}
                rows={3}
                onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
                  setDescription(e.target.value)
                }
              />
            </label>
            <label className={fieldClass}>
              <span className={fieldLabelClass}>Deadline (opsional)</span>
              <input
                className={inputClass}
                type="date"
                value={deadline}
                onChange={(e: ChangeEvent<HTMLInputElement>) =>
                  setDeadline(e.target.value)
                }
              />
            </label>
            <div className={fieldClass}>
              <span className={fieldLabelClass}>Jenis Project</span>
              <span className={rowClass}>
                <label className={rowClass}>
                  <input
                    type="radio"
                    name="project-kind"
                    value="INDIVIDUAL"
                    checked={kind === 'INDIVIDUAL'}
                    onChange={() => setKind('INDIVIDUAL')}
                  />
                  Project Individu
                </label>
                <label className={rowClass}>
                  <input
                    type="radio"
                    name="project-kind"
                    value="TEAM"
                    checked={kind === 'TEAM'}
                    onChange={() => setKind('TEAM')}
                  />
                  Project Tim
                </label>
              </span>
              <p className={mutedClass}>
                {kind === 'TEAM'
                  ? 'Project Tim punya tab Tim Proyek untuk divisi dan undangan anggota.'
                  : 'Project Individu dikerjakan sendiri tanpa tim.'}
              </p>
            </div>
            <div className={fieldClass}>
              <span className={fieldLabelClass}>Rekomendasi Template</span>
              <button
                type="button"
                role="switch"
                aria-checked={recommendTemplate}
                aria-label="Rekomendasi Template"
                className={`${recommendTemplate ? btnYellowClass : btnClass} self-start`}
                onClick={() => setRecommendTemplate((v) => !v)}
              >
                {recommendTemplate ? 'On' : 'Off'}
              </button>
              {!recommendTemplate && (
                <p className={mutedClass}>
                  Project dibuat kosong tanpa template.
                </p>
              )}
              {recommendTemplate && templatesLoading && (
                <p className={mutedClass}>Memuat template...</p>
              )}
              {recommendTemplate && templatesError && (
                <p className="text-mk-red font-bold">{templatesError}</p>
              )}
              {recommendTemplate &&
                !templatesLoading &&
                !templatesError &&
                templates.length === 0 && (
                  <p className={mutedClass}>
                    Belum ada template untuk bidang usaha workspace ini.
                    Project dibuat kosong.
                  </p>
                )}
              {recommendTemplate && templates.length > 0 && (
                <>
                  <label className={fieldClass}>
                    <span className={fieldLabelClass}>Template</span>
                    <select
                      className={inputClass}
                      value={selectedTemplateId}
                      onChange={(e: ChangeEvent<HTMLSelectElement>) =>
                        setSelectedTemplateId(e.target.value)
                      }
                    >
                      {templates.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name}
                          {t.isSystem ? ' (sistem)' : ' (kustom)'}
                        </option>
                      ))}
                    </select>
                  </label>
                  {previewLoading && (
                    <p className={mutedClass}>Memuat pratinjau tugas...</p>
                  )}
                  {!previewLoading && preview && (
                    <div>
                      <p className={mutedClass}>
                        Tugas dari template ({preview.tasks.length}):
                      </p>
                      <ul className="flex flex-col gap-1">
                        {preview.tasks.map((t) => (
                          <li key={t.id}>
                            {t.parent_template_id ? '↳ ' : ''}
                            {t.title}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
            </div>
            {createError && (
              <p className="text-mk-red font-bold">{createError}</p>
            )}
            <button
              type="submit"
              className={btnYellowClass}
              disabled={creating || !name.trim()}
            >
              {creating ? 'Menyimpan...' : 'Simpan Project'}
            </button>
          </form>
        </Modal>
      )}

      {deleting && (
        <Modal title="Hapus Project" onClose={() => setDeleting(null)}>
          <p>
            Hapus project <strong>{deleting.name}</strong>? Semua task di
            dalam project ini juga akan ikut terhapus. Tindakan ini tidak bisa
            dibatalkan.
          </p>
          {deleteError && (
            <p className="text-mk-red font-bold">{deleteError}</p>
          )}
          <span className="flex gap-2 flex-wrap mt-4">
            <button
              type="button"
              className={btnRedClass}
              disabled={deleteBusy}
              onClick={confirmDelete}
            >
              {deleteBusy ? 'Menghapus...' : 'Ya, Hapus'}
            </button>
            <button
              type="button"
              className={btnClass}
              onClick={() => setDeleting(null)}
            >
              Batal
            </button>
          </span>
        </Modal>
      )}
    </div>
  );
}
