// Halaman Daftar Task (Tahap 2 langkah 4): task dari API + split komponen.
//
// - Daftar task di workspace aktif (GET /tasks?workspace_id=...,
//   limit 100), dipetakan ke tipe Task lokal.
// - Buat task (POST /tasks): setelah 201, daftar dimuat ulang karena
//   respons create hanya membawa field ringkas.
// - Klik baris membuka detail: App mengambil GET /tasks/:id.
// - Dipecah tanpa mengubah perilaku ke: TaskFormModal, TaskFilters,
//   TaskTable, TaskPagination, dan hook useTaskFilter di
//   src/components/tasks/.
//
// Nama project + penanggung jawab di tabel (Tahap 2 langkah 9):
// diambil dari daftar project/anggota API yang dimuat halaman ini
// (diteruskan ke TaskTable); task mock tetap memakai lookup lama.
import { useEffect, useState } from 'react';
import type { ProjectKind, RoleName, Task } from '../interfaces/types';
import api, {
  pesanErrorApi,
  taskFromApiTask,
  type CreateTaskInput,
  type Division,
  type Project,
  type Workspace,
  type WorkspaceMember,
} from '../utils/api';
import { TaskFormModal, type TaskFormValues } from '../components/tasks/TaskFormModal';
import { TaskFilters } from '../components/tasks/TaskFilters';
import { TaskTable } from '../components/tasks/TaskTable';
import { TaskPagination } from '../components/tasks/TaskPagination';
import { useTaskFilter } from '../components/tasks/useTaskFilter';
import {
  btnClass,
  btnYellowClass,
  cardClass,
  mutedClass,
  rowClass,
  stackClass,
} from '../components/ui/UiClasses';

const CAN_CREATE_TASK: RoleName[] = ['ADMIN', 'OWNER', 'MANAGER', 'DIVISION_LEADER'];

export function TasksPage({
  activeWorkspace,
  role,
  onSelectTask,
}: {
  activeWorkspace: Workspace | null;
  role: RoleName;
  /** `kind` dicari dari daftar project (v1.2 langkah 3): supaya bagian
      delegasi di Detail Tugas tetap tampil benar untuk project TEAM
      walau task dibuka dari Daftar Tugas global. */
  onSelectTask: (id: string, kind?: ProjectKind) => void;
}) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  // Divisi + anggota workspace aktif (Tahap 2 langkah 6): dipakai
  // pilihan divisi/penanggung jawab di form buat task dan pilihan
  // divisi di filter — id dari sini selalu ada di workspace.
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  // Workspace yang datanya sudah dimuat; loading diturunkan dari sini
  // (pola ProjectsPage) supaya effect tidak memanggil setState sinkron.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading = activeWorkspace !== null && loadedFor !== activeWorkspace.id;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const filter = useTaskFilter(tasks);

  const fetchWorkspaceData = (workspaceId: string, isCancelled?: () => boolean) => {
    return Promise.all([
      api.listTasks(workspaceId),
      api.listProjects(workspaceId),
      api.listDivisions(workspaceId),
      api.listWorkspaceMembers(workspaceId),
    ])
      .then(([apiTasks, apiProjects, apiDivisions, apiMembers]) => {
        if (isCancelled?.()) return;
        setTasks(apiTasks.map(taskFromApiTask));
        setProjects(apiProjects);
        setDivisions(apiDivisions);
        setMembers(apiMembers);
        setError(null);
      })
      .catch((err: unknown) => {
        if (isCancelled?.()) return;
        setError(pesanErrorApi(err));
        setTasks([]);
        setProjects([]);
        setDivisions([]);
        setMembers([]);
      })
      .finally(() => {
        if (!isCancelled?.()) setLoadedFor(workspaceId);
      });
  };

  useEffect(() => {
    if (!activeWorkspace) {
      return;
    }
    let cancelled = false;
    void fetchWorkspaceData(activeWorkspace.id, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace]);

  const submitTask = async (values: TaskFormValues) => {
    if (!activeWorkspace) return;
    const input: CreateTaskInput = {
      workspace_id: activeWorkspace.id,
      project_id: values.projectId,
      title: values.title,
      description: values.description || undefined,
      priority: values.priority,
      // Form tanggal -> ISO datetime (konvensi yang sama dengan langkah 3).
      deadline: `${values.deadline}T00:00:00.000Z`,
      assignee_id: values.assigneeId || undefined,
      division_id: values.divisionId || undefined,
    };
    setFormSubmitting(true);
    setFormError(null);
    try {
      await api.createTask(input);
      await fetchWorkspaceData(activeWorkspace.id);
      setShowForm(false);
      filter.setPage(1);
      setNotice('Task dibuat.');
    } catch (err) {
      setFormError(pesanErrorApi(err));
    } finally {
      setFormSubmitting(false);
    }
  };

  if (!activeWorkspace) {
    return (
      <div className={stackClass}>
        <div className={cardClass}>
          <p className={mutedClass}>
            Pilih workspace aktif dulu di menu Workspace untuk melihat
            daftar task.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className={stackClass}>
      {CAN_CREATE_TASK.includes(role) && (
        <div className={rowClass}>
          <button
            type="button"
            className={btnYellowClass}
            onClick={() => {
              setFormError(null);
              setShowForm(true);
            }}
          >
            + Tambah Tugas
          </button>
        </div>
      )}

      {showForm && (
        <TaskFormModal
          projects={projects}
          divisions={divisions}
          members={members}
          initialProjectId={projects[0]?.id ?? ''}
          submitting={formSubmitting}
          error={formError}
          onClose={() => setShowForm(false)}
          onSubmit={submitTask}
        />
      )}

      {notice && (
        <p className={mutedClass} role="status">
          {notice}
        </p>
      )}

      {loading && <p className={mutedClass}>Memuat task...</p>}

      {error && (
        <div className={cardClass}>
          <p role="alert">{error}</p>
          <button
            type="button"
            className={btnClass}
            onClick={() => {
              setLoadedFor(null);
              void fetchWorkspaceData(activeWorkspace.id);
            }}
          >
            Coba lagi
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <TaskFilters
            query={filter.query}
            statusFilter={filter.statusFilter}
            priorityFilter={filter.priorityFilter}
            divisionFilter={filter.divisionFilter}
            divisions={divisions}
            onQueryChange={(value) => {
              filter.setQuery(value);
              filter.resetPage();
            }}
            onStatusChange={(value) => {
              filter.setStatusFilter(value);
              filter.resetPage();
            }}
            onPriorityChange={(value) => {
              filter.setPriorityFilter(value);
              filter.resetPage();
            }}
            onDivisionChange={(value) => {
              filter.setDivisionFilter(value);
              filter.resetPage();
            }}
          />

          <TaskTable
            tasks={filter.pageItems}
            projects={projects}
            members={members}
            onSelectTask={(id) => {
              const task = tasks.find((t) => t.id === id);
              const kind = task
                ? projects.find((p) => p.id === task.projectId)?.kind
                : undefined;
              onSelectTask(id, kind);
            }}
          />

          <TaskPagination
            safePage={filter.safePage}
            totalPages={filter.totalPages}
            total={filter.filtered.length}
            onPrev={() => filter.setPage(filter.safePage - 1)}
            onNext={() => filter.setPage(filter.safePage + 1)}
          />
        </>
      )}
    </div>
  );
}
