// Bagian anggota proyek di tab Tim Proyek (v1.2 langkah 4).
//
// Daftar dari GET /projects/:id/members: owner proyek di urutan
// pertama (diberi chip "Owner Proyek" lewat ownerId dari detail
// proyek), lalu anggota dari project_members. Belum ada ubah role /
// keluarkan anggota: endpoint-nya belum ada di backend, karena
// undangan proyek tidak membuat keanggotaan workspace.
import type { ProjectMember } from '../../utils/api';
import { labelRoleApi } from '../../utils/workspace';
import { Chip } from '../ui/Chip';
import {
  cardClass,
  mutedClass,
  rowClass,
  sectionLabelClass,
  sectionTitleClass,
} from '../ui/UiClasses';

export function ProjectMemberSection({
  members,
  ownerId,
}: {
  members: ProjectMember[];
  ownerId: string;
}) {
  return (
    <div className={cardClass}>
      <h3 className={sectionTitleClass}>Anggota Proyek</h3>
      <p className={sectionLabelClass}>{members.length} anggota</p>
      {members.length === 0 && (
        <p className={mutedClass}>Belum ada anggota.</p>
      )}
      {members.map((m) => (
        <div key={m.id} className={`${rowClass} justify-between mb-2`}>
          <span>
            <strong>{m.name}</strong>{' '}
            <span className={mutedClass}>· {m.email}</span>
          </span>
          <span className={rowClass}>
            {m.id === ownerId && (
              <Chip className="bg-mk-yellow-soft">Owner Proyek</Chip>
            )}
            <Chip>{labelRoleApi(m.role.name)}</Chip>
          </span>
        </div>
      ))}
    </div>
  );
}
