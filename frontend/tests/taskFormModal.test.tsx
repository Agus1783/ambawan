import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { TaskFormModal } from '../src/components/tasks/TaskFormModal';
import type {
  Division,
  Project,
  WorkspaceMember,
} from '../src/utils/api';

const projects: Project[] = [
  {
    id: 'prj_1',
    workspace_id: 'ws_1',
    name: 'Aplikasi Absensi',
    description: null,
    deadline: null,
    owner_id: 'u1',
    industry_id: null,
    project_template_id: null,
    taskCount: 0,
    completedTaskCount: 0,
  },
];
const divisions: Division[] = [];
const members: WorkspaceMember[] = [];

function fillRequiredFields() {
  fireEvent.change(
    screen.getByPlaceholderText('Contoh: Membuat API absensi'),
    { target: { value: 'Task baru' } },
  );
  fireEvent.change(screen.getByLabelText('Deadline (opsional)'), {
    target: { value: '2026-12-20' },
  });
}

describe('TaskFormModal (v1.2 langkah 3: fixedProjectId)', () => {
  it('menyembunyikan dropdown Project dan memakai fixedProjectId saat submit', () => {
    const onSubmit = vi.fn();
    render(
      <TaskFormModal
        projects={[]}
        divisions={divisions}
        members={members}
        initialProjectId=""
        fixedProjectId="prj_1"
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.queryByText('Project')).not.toBeInTheDocument();
    expect(screen.getByText('Simpan Task')).not.toBeDisabled();

    fillRequiredFields();
    fireEvent.click(screen.getByText('Simpan Task'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'prj_1', title: 'Task baru' }),
    );
  });

  it('menampilkan dropdown Project bila fixedProjectId tidak diisi', () => {
    const onSubmit = vi.fn();
    render(
      <TaskFormModal
        projects={projects}
        divisions={divisions}
        members={members}
        initialProjectId="prj_1"
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    expect(screen.getByText('Project')).toBeInTheDocument();

    fillRequiredFields();
    fireEvent.click(screen.getByText('Simpan Task'));

    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ projectId: 'prj_1' }),
    );
  });

  it('tombol Simpan nonaktif bila tidak ada project dan tanpa fixedProjectId', () => {
    render(
      <TaskFormModal
        projects={[]}
        divisions={divisions}
        members={members}
        initialProjectId=""
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );

    expect(screen.getByText('Simpan Task')).toBeDisabled();
  });

  it('deadline kosong tetap bisa submit (deadline opsional)', () => {
    const onSubmit = vi.fn();
    render(
      <TaskFormModal
        projects={[]}
        divisions={divisions}
        members={members}
        initialProjectId=""
        fixedProjectId="prj_1"
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByPlaceholderText('Contoh: Membuat API absensi'),
      { target: { value: 'Task tanpa deadline' } },
    );
    fireEvent.click(screen.getByText('Simpan Task'));

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({ title: 'Task tanpa deadline', deadline: '' }),
    );
  });

  it('judul kosong menampilkan pesan validasi, bukan diam saja', () => {
    const onSubmit = vi.fn();
    render(
      <TaskFormModal
        projects={[]}
        divisions={divisions}
        members={members}
        initialProjectId=""
        fixedProjectId="prj_1"
        submitting={false}
        error={null}
        onClose={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.click(screen.getByText('Simpan Task'));

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Judul task wajib diisi.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
