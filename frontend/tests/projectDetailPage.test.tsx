import { afterEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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
  const fetchMock = vi.fn(async (url: unknown, init?: { method?: string }) => {
    const u = String(url);
    let data: unknown = [];
    if (u.includes('/projects/') && u.endsWith('/members')) {
      data = [
        {
          id: 'u1',
          name: 'Agus',
          email: 'agus@example.com',
          role: { id: 'role-owner', name: 'OWNER', is_system: true },
        },
        {
          id: 'u2',
          name: 'Raihan',
          email: 'raihan@example.com',
          role: { id: 'role-member', name: 'MEMBER', is_system: true },
        },
      ];
    } else if (u.includes('/projects/')) {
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
    } else if (u.includes('/invitations')) {
      if (init?.method === 'POST') {
        data = {
          id: 'inv_baru',
          workspace_id: 'ws_1',
          project_id: 'prj_1',
          email: 'baru@example.com',
          role: { id: 'role-member', name: 'MEMBER', is_system: true },
          status: 'PENDING',
          expires_at: '2026-12-20T00:00:00.000Z',
        };
      } else {
        data = [
          {
            id: 'inv_1',
            workspace_id: 'ws_1',
            project_id: 'prj_1',
            email: 'andra@example.com',
            role: { id: 'role-member', name: 'MEMBER', is_system: true },
            status: 'PENDING',
            invited_by: { id: 'u1', name: 'Agus' },
            expires_at: '2026-12-20T00:00:00.000Z',
          },
          {
            id: 'inv_2',
            workspace_id: 'ws_1',
            project_id: null,
            email: 'workspace-saja@example.com',
            role: { id: 'role-member', name: 'MEMBER', is_system: true },
            status: 'PENDING',
            invited_by: { id: 'u1', name: 'Agus' },
            expires_at: '2026-12-20T00:00:00.000Z',
          },
        ];
      }
    } else if (u.endsWith('/roles')) {
      data = [
        {
          id: 'role-owner',
          name: 'OWNER',
          description: null,
          is_system: true,
          permissions: [],
        },
        {
          id: 'role-member',
          name: 'MEMBER',
          description: null,
          is_system: true,
          permissions: [],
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

describe('ProjectDetailPage (v1.2 langkah 3 + 4: tab Tugas + Tim Proyek)', () => {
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
  });

  it('tab Tim Proyek: anggota proyek + undangan tersaring ke proyek ini', async () => {
    stubFetch('TEAM');
    render(
      <ProjectDetailPage
        activeWorkspace={workspace}
        projectId="prj_1"
        role="OWNER"
        onSelectTask={vi.fn()}
      />,
    );

    await screen.findByText(/Project Tim/);
    screen.getByText('Tim Proyek').click();

    expect(await screen.findByText('Anggota Proyek')).toBeInTheDocument();
    expect(screen.getByText('Raihan')).toBeInTheDocument();
    expect(screen.getByText('Owner Proyek')).toBeInTheDocument();
    // Form undang + daftar undangan proyek ini saja.
    expect(screen.getByText('Undang Anggota')).toBeInTheDocument();
    expect(screen.getByText('andra@example.com')).toBeInTheDocument();
    expect(
      screen.queryByText('workspace-saja@example.com'),
    ).not.toBeInTheDocument();
  });

  it('undang dari tab Tim Proyek mengirim project_id', async () => {
    const fetchMock = stubFetch('TEAM');
    render(
      <ProjectDetailPage
        activeWorkspace={workspace}
        projectId="prj_1"
        role="OWNER"
        onSelectTask={vi.fn()}
      />,
    );

    await screen.findByText(/Project Tim/);
    screen.getByText('Tim Proyek').click();
    await screen.findByText('Undang Anggota');

    fireEvent.change(screen.getByPlaceholderText('nama@email.com'), {
      target: { value: 'baru@example.com' },
    });
    screen.getByText('Kirim Undangan').click();

    await waitFor(() => {
      const post = fetchMock.mock.calls.find(
        ([url, init]) =>
          String(url).includes('/workspaces/ws_1/invitations') &&
          (init as { method?: string } | undefined)?.method === 'POST',
      );
      expect(post).toBeDefined();
      const body = JSON.parse(
        (post?.[1] as { body: string }).body,
      ) as Record<string, unknown>;
      expect(body).toMatchObject({
        email: 'baru@example.com',
        role_id: 'role-member',
        project_id: 'prj_1',
      });
    });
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
