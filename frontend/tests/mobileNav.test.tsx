import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import '@testing-library/jest-dom/vitest';
import { MobileNav } from '../src/components/layout/Sidebar';

// Navigasi bawah layar sempit (< lg): sidebar disembunyikan di ukuran
// ini, jadi bilah ini satu-satunya jalan pindah menu (temuan e2e
// 2026-12-13).
describe('MobileNav', () => {
  it('menampilkan menu sesuai role dan memanggil onNavigate saat diklik', () => {
    const onNavigate = vi.fn();
    render(<MobileNav page="dashboard" role="OWNER" onNavigate={onNavigate} />);

    expect(screen.getByText('Dashboard')).toBeInTheDocument();
    expect(screen.getByText('Workspace')).toBeInTheDocument();
    expect(screen.getByText('Project')).toBeInTheDocument();
    expect(screen.getByText('Tugas Saya')).toBeInTheDocument();
    expect(screen.getByText('Dashboard')).toHaveAttribute(
      'aria-current',
      'page',
    );

    fireEvent.click(screen.getByText('Project'));
    expect(onNavigate).toHaveBeenCalledWith('projects');
  });

  it('menu Project disembunyikan untuk MEMBER dan Detail Project menandai Project aktif', () => {
    render(
      <MobileNav page="projectDetail" role="MEMBER" onNavigate={vi.fn()} />,
    );

    expect(screen.queryByText('Project')).not.toBeInTheDocument();
    expect(screen.getByText('Dashboard')).not.toHaveAttribute('aria-current');
  });
});
