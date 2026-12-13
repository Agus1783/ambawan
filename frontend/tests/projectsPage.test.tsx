import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ProjectsPage } from '../src/pages/ProjectsPage';
import type { Workspace } from '../src/utils/api';

const workspace: Workspace = {
  id: 'ws_1',
  name: 'Kuliah',
  industry: { id: 'ind_1', name: 'Teknologi' },
  owner_id: 'u1',
  is_owner: true,
  role: { id: 'role-owner', name: 'OWNER', is_system: true },
};

function stubFetch() {
  const fetchMock = vi.fn(async (url: unknown, init?: { method?: string }) => {
    const u = String(url);
    let data: unknown = [];
    if (u.includes('/project-suggestions')) {
      data = [
        {
          id: 'tpl_1',
          name: 'Aplikasi Absensi Siswa',
          description: null,
          industry: { id: 'ind_1', name: 'Teknologi' },
        },
      ];
    } else if (u.includes('/project-templates')) {
      data = [
        {
          id: 'tpl_1',
          industry_id: 'ind_1',
          workspace_id: null,
          name: 'Aplikasi Absensi Siswa',
          description: null,
          is_system: true,
        },
        {
          id: 'tpl_2',
          industry_id: null,
          workspace_id: 'ws_1',
          name: 'Template Kuliahku',
          description: null,
          is_system: false,
        },
      ];
    } else if (u.includes('/projects/templates/')) {
      data = {
        id: 'tpl_1',
        name: 'Aplikasi Absensi Siswa',
        tasks: [
          {
            id: 'tt_1',
            parent_template_id: null,
            title: 'Desain database',
            description: null,
            priority: 'P1',
            sort_order: 1,
          },
          {
            id: 'tt_2',
            parent_template_id: 'tt_1',
            title: 'Buat tabel siswa',
            description: null,
            priority: 'P2',
            sort_order: 2,
          },
        ],
      };
    } else if (u.includes('/projects?')) {
      data = [
        {
          id: 'prj_1',
          workspace_id: 'ws_1',
          name: 'Aplikasi Absensi',
          description: null,
          deadline: null,
          owner_id: 'u1',
          industry_id: 'ind_1',
          project_template_id: null,
          kind: 'TEAM',
          taskCount: 2,
          completedTaskCount: 1,
        },
      ];
    } else if (u.endsWith('/projects') && init?.method === 'POST') {
      data = {
        id: 'prj_baru',
        workspace_id: 'ws_1',
        name: 'Project Baru',
        description: null,
        deadline: null,
        owner_id: 'u1',
        industry_id: 'ind_1',
        project_template_id: 'tpl_1',
        kind: 'TEAM',
        createdTasks: 2,
      };
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({ success: true, message: 'OK', data }),
    };
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderPage(onOpenProject = vi.fn()) {
  render(
    <ProjectsPage
      activeWorkspace={workspace}
      canManageProjects
      onOpenProject={onOpenProject}
    />,
  );
  return onOpenProject;
}

describe('ProjectsPage (v1.2 langkah 5: template picker + kind + detail)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('Lihat Detail membuka halaman Detail Project, bukan modal', async () => {
    stubFetch();
    const onOpenProject = renderPage();

    expect(await screen.findByText('Aplikasi Absensi')).toBeInTheDocument();
    expect(screen.getByText(/Project Tim/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Lihat Detail'));
    expect(onOpenProject).toHaveBeenCalledWith('prj_1');
  });

  it('buat project Tim dengan template mengirim kind + project_template_id', async () => {
    const fetchMock = stubFetch();
    renderPage();

    await screen.findByText('Aplikasi Absensi');
    fireEvent.click(screen.getByText('+ Buat Project'));

    fireEvent.change(
      await screen.findByPlaceholderText('Contoh: Sistem Perpustakaan'),
      { target: { value: 'Project Baru' } },
    );
    fireEvent.click(screen.getByLabelText(/Project Tim/));
    fireEvent.click(screen.getByRole('switch', { name: 'Rekomendasi Template' }));

    // Pemilih template muncul (saran + kustom, tanpa duplikat) dan
    // pratinjau tugas template pertama tampil.
    expect(
      await screen.findByRole('option', {
        name: 'Aplikasi Absensi Siswa (sistem)',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('option', { name: 'Template Kuliahku (kustom)' }),
    ).toBeInTheDocument();
    expect(await screen.findByText(/Desain database/)).toBeInTheDocument();

    fireEvent.click(screen.getByText('Simpan Project'));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/projects') &&
          (init as { method?: string } | undefined)?.method === 'POST',
      );
      expect(post).toBeDefined();
      const body = JSON.parse(
        (post?.[1] as { body: string }).body,
      ) as Record<string, unknown>;
      expect(body).toMatchObject({
        workspace_id: 'ws_1',
        name: 'Project Baru',
        kind: 'TEAM',
        project_template_id: 'tpl_1',
        apply_task_template: true,
      });
    });
    expect(
      await screen.findByText(
        'Project dibuat dengan 2 tugas dari template.',
      ),
    ).toBeInTheDocument();
  });

  it('buat project default: Individu tanpa template', async () => {
    const fetchMock = stubFetch();
    renderPage();

    await screen.findByText('Aplikasi Absensi');
    fireEvent.click(screen.getByText('+ Buat Project'));

    fireEvent.change(
      await screen.findByPlaceholderText('Contoh: Sistem Perpustakaan'),
      { target: { value: 'Project Solo' } },
    );
    fireEvent.click(screen.getByText('Simpan Project'));

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).endsWith('/projects') &&
          (init as { method?: string } | undefined)?.method === 'POST',
      );
      expect(post).toBeDefined();
      const body = JSON.parse(
        (post?.[1] as { body: string }).body,
      ) as Record<string, unknown>;
      expect(body).toMatchObject({ name: 'Project Solo', kind: 'INDIVIDUAL' });
      expect(body).not.toHaveProperty('project_template_id');
    });
  });
});
