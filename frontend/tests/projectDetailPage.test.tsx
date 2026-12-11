import { afterEach, describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { ProjectDetailPage } from '../src/pages/ProjectDetailPage';
import type { ProjectKind } from '../src/interfaces/types';
import type { Workspace } from '../src/utils/api';

const workspace: Workspace = {
  id: 'ws_1',
  name: 'Kuliah',
  industry: null,
  owner_id: 'u1',
  is_owner: true,
  role: { id: 'role-owner', name: 'OWNER', is_system: true },
};

function stubFetch(kind: ProjectKind) {
  const fetchMock = vi.fn(async (url: unknown) => {
    const u = String(url);
    let data: unknown = [];
    if (u.includes('/projects/')) {
      data = {
        id: 'prj_1',
        workspace_id: 'ws_1',
        name: 'Aplikasi Absensi',
        description: null,
        deadline: null,
        owner_id: 'u1',
        industry_id: null,
        project_template_id: null,
        kind,
        tasks: [],
      };
    } else if (u.includes('/tasks?')) {
      data = [
        {
          id: 't1',
          workspace_id: 'ws_1',
          title: 'Membuat API Login',
          status: 'IN_PROGRESS',
          priority: 'P1',
          deadline: '2026-12-01',
          project: { id: 'prj_1', name: 'Aplikasi Absensi' },
          division: null,
          assignee: null,
        },
      ];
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

describe('ProjectDetailPage (v1.2 langkah 3: tab Tugas + gating kind)', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('project TEAM: tab Tim Proyek tampil dan klik baris meneruskan kind TEAM', async () => {
    stubFetch('TEAM');
    const onSelectTask = vi.fn();
    render(
      <ProjectDetailPage
        activeWorkspace={workspace}
        projectId="prj_1"
        role="OWNER"
        onSelectTask={onSelectTask}
      />,
    );

    // 'Aplikasi Absensi' muncul dua kali (judul halaman + sel tabel),
    // jadi tunggu label jenis yang unik di kartu header.
    await screen.findByText(/Project Tim/);
    expect(screen.getByText('Tim Proyek')).toBeInTheDocument();
    expect(await screen.findByText('Membuat API Login')).toBeInTheDocument();

    screen.getByText('Membuat API Login').click();
    expect(onSelectTask).toHaveBeenCalledWith('t1', 'TEAM');

    screen.getByText('Tim Proyek').click();
    expect(
      await screen.findByText('Tim Proyek menyusul di langkah 4.'),
    ).toBeInTheDocument();
  });

  it('project INDIVIDUAL: tab Tim Proyek disembunyikan', async () => {
    stubFetch('INDIVIDUAL');
    render(
      <ProjectDetailPage
        activeWorkspace={workspace}
        projectId="prj_1"
        role="OWNER"
        onSelectTask={vi.fn()}
      />,
    );

    await screen.findByText(/Project Individu/);
    expect(screen.queryByText('Tim Proyek')).not.toBeInTheDocument();
    expect(screen.getByText('Tugas')).toBeInTheDocument();
  });
});
