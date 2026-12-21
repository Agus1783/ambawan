// Halaman Detail Project (v1.2 langkah 3 + 4): tab Tugas + tab
// Tim Proyek.
//
// - Tab Tugas: daftar task project ini (GET /tasks?project_id=...),
//   pencarian kata kunci server-side dengan debounce 300 ms
//   (parameter `search`, ILIKE judul/deskripsi — Tugas 5), filter
//   status/prioritas/divisi + paginasi, dan form buat task tanpa
//   dropdown Project (project sudah tetap dari konteks).
// - Tab Tim Proyek (langkah 4): hanya untuk project TEAM
//   (kind === 'TEAM'). Isinya anggota proyek
//   (GET /projects/:id/members), divisi (DivisionSection dipakai
//   ulang), dan undangan khusus proyek ini (InvitationSection
//   dengan project_id selalu terisi; daftarnya disaring dari
//   undangan workspace). Data tim dimuat saat tab pertama dibuka.
// - Klik baris membuka Detail Tugas; tombol kembali di sana mengarah
//   balik ke halaman ini (taskDetailBack 'projectDetail' di App).
import { useEffect, useRef, useState } from 'react';
import type { ProjectKind, RoleName, Task } from '../interfaces/types';
import api, {
  pesanErrorApi,
  taskFromApiTask,
  type CreateTaskInput,
  type Division,
  type Invitation,
  type Project,
  type ProjectDetail,
  type ProjectMember,
  type Workspace,
  type WorkspaceMember,
  type WorkspaceRoleDetail,
} from '../utils/api';
import {
  TaskFormModal,
  type TaskFormValues,
} from '../components/tasks/TaskFormModal';
import { TaskFilters } from '../components/tasks/TaskFilters';
import { TaskTable } from '../components/tasks/TaskTable';
import { TaskPagination } from '../components/tasks/TaskPagination';
import { useTaskFilter } from '../components/tasks/useTaskFilter';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { DivisionSection } from '../components/organization/DivisionSection';
import { InvitationSection } from '../components/organization/InvitationSection';
import { ProjectMemberSection } from '../components/organization/ProjectMemberSection';
import {
  btnClass,
  btnYellowClass,
  cardClass,
  mutedClass,
  rowClass,
  sectionTitleClass,
  stackClass,
} from '../components/ui/UiClasses';

const CAN_CREATE_TASK: RoleName[] = [
  'ADMIN',
  'OWNER',
  'MANAGER',
  'DIVISION_LEADER',
];
// Gerbang tab Tim Proyek: sama dengan halaman Organisasi.
const CAN_MANAGE_DIVISIONS: RoleName[] = ['ADMIN', 'OWNER'];
const CAN_INVITE: RoleName[] = ['ADMIN', 'OWNER', 'DIVISION_LEADER'];

type DetailTab = 'tasks' | 'team';

export function ProjectDetailPage({
  activeWorkspace,
  projectId,
  role,
  onSelectTask,
}: {
  activeWorkspace: Workspace | null;
  projectId: string | null;
  role: RoleName;
  onSelectTask: (id: string, kind: ProjectKind) => void;
}) {
  const [project, setProject] = useState<ProjectDetail | null>(null);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [divisions, setDivisions] = useState<Division[]>([]);
  const [members, setMembers] = useState<WorkspaceMember[]>([]);
  // Project yang datanya sudah dimuat; loading diturunkan dari sini
  // (pola TasksPage) supaya effect tidak memanggil setState sinkron.
  const [loadedFor, setLoadedFor] = useState<string | null>(null);
  const loading =
    activeWorkspace !== null &&
    projectId !== null &&
    loadedFor !== `${activeWorkspace.id}:${projectId}`;
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [tab, setTab] = useState<DetailTab>('tasks');

  // Data tab Tim Proyek (langkah 4), dimuat saat tab pertama dibuka.
  const [projectMembers, setProjectMembers] = useState<ProjectMember[]>([]);
  const [invitations, setInvitations] = useState<Invitation[]>([]);
  const [roles, setRoles] = useState<WorkspaceRoleDetail[]>([]);
  const [teamLoadedFor, setTeamLoadedFor] = useState<string | null>(null);
  const [teamError, setTeamError] = useState<string | null>(null);

  const filter = useTaskFilter(tasks);

  // Pencarian tugas server-side (Tugas 5): input langsung tampil,
  // nilai yang dikirim ke API tertunda 300 ms setelah berhenti
  // mengetik (debounce) supaya tidak memanggil API tiap ketikan.
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebouncedValue(searchInput.trim(), 300);
  // Kata kunci yang hasil pencariannya sudah dimuat; indikator
  // "mencari" diturunkan dari selisihnya dengan debouncedSearch
  // (pola loadedFor di atas, tanpa setState sinkron di effect).
  const [searchedFor, setSearchedFor] = useState('');
  const searching = debouncedSearch !== searchedFor;

  const fetchProjectData = (
    workspaceId: string,
    pid: string,
    isCancelled?: () => boolean,
    search?: string,
  ) => {
    return Promise.all([
      api.getProject(pid),
      api.listTasks(workspaceId, { projectId: pid, search: search || undefined }),
      api.listDivisions(workspaceId),
      api.listWorkspaceMembers(workspaceId),
    ])
      .then(([apiProject, apiTasks, apiDivisions, apiMembers]) => {
        if (isCancelled?.()) return;
        setProject(apiProject);
        setTasks(apiTasks.map(taskFromApiTask));
        setDivisions(apiDivisions);
        setMembers(apiMembers);
        setError(null);
      })
      .catch((err: unknown) => {
        if (isCancelled?.()) return;
        setError(pesanErrorApi(err));
        setProject(null);
        setTasks([]);
        setDivisions([]);
        setMembers([]);
      })
      .finally(() => {
        if (!isCancelled?.()) setLoadedFor(`${workspaceId}:${pid}`);
      });
  };

  useEffect(() => {
    if (!activeWorkspace || !projectId) {
      return;
    }
    let cancelled = false;
    void fetchProjectData(activeWorkspace.id, projectId, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, projectId]);

  // Muat ulang daftar tugas saja saat kata kunci pencarian berubah
  // (setelah debounce). Render pertama dilewati karena data awal
  // sudah dimuat effect di atas; filter status/prioritas/divisi
  // tetap diterapkan di klien atas hasil pencarian server.
  const searchMounted = useRef(false);
  useEffect(() => {
    if (!searchMounted.current) {
      searchMounted.current = true;
      return;
    }
    if (!activeWorkspace || !projectId) {
      return;
    }
    let cancelled = false;
    api
      .listTasks(activeWorkspace.id, {
        projectId,
        search: debouncedSearch || undefined,
      })
      .then((apiTasks) => {
        if (cancelled) return;
        setTasks(apiTasks.map(taskFromApiTask));
        setError(null);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(pesanErrorApi(err));
      })
      .finally(() => {
        if (!cancelled) setSearchedFor(debouncedSearch);
      });
    return () => {
      cancelled = true;
    };
  }, [debouncedSearch, activeWorkspace, projectId]);

  const fetchTeamData = (
    workspaceId: string,
    pid: string,
    isCancelled?: () => boolean,
  ) => {
    return Promise.all([
      api.listProjectMembers(pid),
      api.listInvitations(workspaceId),
      api.listWorkspaceRoles(workspaceId),
    ])
      .then(([apiMembers, apiInvitations, apiRoles]) => {
        if (isCancelled?.()) return;
        setProjectMembers(apiMembers);
        // Daftar undangan workspace disaring ke proyek ini saja.
        setInvitations(apiInvitations.filter((inv) => inv.project_id === pid));
        setRoles(apiRoles);
        setTeamError(null);
      })
      .catch((err: unknown) => {
        if (isCancelled?.()) return;
        setTeamError(pesanErrorApi(err));
        setProjectMembers([]);
        setInvitations([]);
        setRoles([]);
      })
      .finally(() => {
        if (!isCancelled?.()) setTeamLoadedFor(`${workspaceId}:${pid}`);
      });
  };

  const isTeamProject = project?.kind === 'TEAM';

  useEffect(() => {
    if (!activeWorkspace || !projectId || tab !== 'team' || !isTeamProject) {
      return;
    }
    if (teamLoadedFor === `${activeWorkspace.id}:${projectId}`) {
      return;
    }
    let cancelled = false;
    void fetchTeamData(activeWorkspace.id, projectId, () => cancelled);
    return () => {
      cancelled = true;
    };
  }, [activeWorkspace, projectId, tab, isTeamProject, teamLoadedFor]);

  // Setelah aksi di tab Tim Proyek: muat ulang data tim + divisi/
  // anggota workspace (dipakai DivisionSection dan form task).
  const reloadTeam = () => {
    if (!activeWorkspace || !projectId) return;
    void fetchProjectData(activeWorkspace.id, projectId);
    void fetchTeamData(activeWorkspace.id, projectId);
  };

  const submitTask = async (values: TaskFormValues) => {
    if (!activeWorkspace || !project) return;
    const input: CreateTaskInput = {
      workspace_id: activeWorkspace.id,
      project_id: values.projectId,
      title: values.title,
      description: values.description || undefined,
      priority: values.priority,
      // Form tanggal -> ISO datetime (konvensi yang sama dengan langkah 3);
      // deadline kosong = tidak dikirim (opsional di backend).
      deadline: values.deadline
        ? `${values.deadline}T00:00:00.000Z`
        : undefined,
      assignee_id: values.assigneeId || undefined,
      division_id: values.divisionId || undefined,
    };
    setFormSubmitting(true);
    setFormError(null);
    try {
      await api.createTask(input);
      await fetchProjectData(activeWorkspace.id, project.id, undefined, debouncedSearch);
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
            detail project.
          </p>
        </div>
      </div>
    );
  }

  if (!projectId) {
    return (
      <div className={stackClass}>
        <div className={cardClass}>
          <p className={mutedClass}>Pilih project dulu di menu Project.</p>
        </div>
      </div>
    );
  }

  // Project untuk TaskTable: satu baris supaya nama project tampil,
  // bukan id mentah (pola TasksPage).
  const tableProjects: Project[] = project
    ? [
        {
          ...project,
          taskCount: tasks.length,
          completedTaskCount: tasks.filter((t) => t.status === 'COMPLETED')
            .length,
        },
      ]
    : [];

  const isTeam = isTeamProject;
  const teamLoading =
    isTeam &&
    activeWorkspace !== null &&
    projectId !== null &&
    teamLoadedFor !== `${activeWorkspace.id}:${projectId}`;
  const kindLabel = project
    ? isTeam
      ? 'Project Tim'
      : 'Project Individu'
    : '';

  return (
    <div className={stackClass}>
      <div className={cardClass}>
        <h2 className={sectionTitleClass}>
          {project?.name ?? 'Memuat project...'}
        </h2>
        {project?.description && (
          <p className={mutedClass}>{project.description}</p>
        )}
        <p className={mutedClass}>
          {kindLabel}
          {project?.deadline
            ? ` • Deadline ${project.deadline.slice(0, 10)}`
            : ''}
          {` • ${tasks.length} task`}
        </p>
      </div>

      {notice && (
        <p className={mutedClass} role="status">
          {notice}
        </p>
      )}

      <div className={rowClass}>
        <button
          type="button"
          className={tab === 'tasks' ? btnYellowClass : btnClass}
          onClick={() => setTab('tasks')}
        >
          Tugas
        </button>
        {isTeam && (
          <button
            type="button"
            className={tab === 'team' ? btnYellowClass : btnClass}
            onClick={() => setTab('team')}
          >
            Tim Proyek
          </button>
        )}
      </div>

      {tab === 'tasks' && (
        <>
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

          {showForm && project && (
            <TaskFormModal
              projects={[]}
              divisions={divisions}
              members={members}
              initialProjectId={project.id}
              fixedProjectId={project.id}
              submitting={formSubmitting}
              error={formError}
              onClose={() => setShowForm(false)}
              onSubmit={submitTask}
            />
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
                  void fetchProjectData(activeWorkspace.id, projectId);
                }}
              >
                Coba lagi
              </button>
            </div>
          )}

          {!loading && !error && (
            <>
              <TaskFilters
                query={searchInput}
                statusFilter={filter.statusFilter}
                priorityFilter={filter.priorityFilter}
                divisionFilter={filter.divisionFilter}
                divisions={divisions}
                onQueryChange={(value) => {
                  setSearchInput(value);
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

              {searching && (
                <p className={mutedClass}>Mencari tugas...</p>
              )}

              <TaskTable
                tasks={filter.pageItems}
                projects={tableProjects}
                members={members}
                onSelectTask={(id) =>
                  onSelectTask(id, project?.kind ?? 'INDIVIDUAL')
                }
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
        </>
      )}

      {tab === 'team' && isTeam && project && (
        <>
          {teamLoading && (
            <p className={mutedClass}>Memuat tim proyek...</p>
          )}

          {teamError && (
            <div className={cardClass}>
              <p role="alert">{teamError}</p>
              <button
                type="button"
                className={btnClass}
                onClick={() => {
                  setTeamLoadedFor(null);
                  void fetchTeamData(activeWorkspace.id, projectId);
                }}
              >
                Coba lagi
              </button>
            </div>
          )}

          {!teamLoading && !teamError && (
            <>
              <ProjectMemberSection
                members={projectMembers}
                ownerId={project.owner_id}
              />
              <DivisionSection
                workspaceId={activeWorkspace.id}
                divisions={divisions}
                members={members}
                canManageDivisions={CAN_MANAGE_DIVISIONS.includes(role)}
                onChanged={reloadTeam}
                onNotice={setNotice}
              />
              <InvitationSection
                workspaceId={activeWorkspace.id}
                projectId={project.id}
                invitations={invitations}
                roles={roles}
                canInvite={CAN_INVITE.includes(role)}
                onChanged={reloadTeam}
                onNotice={setNotice}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
