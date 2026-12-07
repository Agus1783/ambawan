-- =========================================================
-- AmbaDo — Database Schema v2.2 (PRD v1.2, 30 Nov 2026)
-- PostgreSQL
--
-- v2.2: tambah kolom `kind` di tabel projects
--   (VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL' + CHECK
--   chk_project_kind IN ('INDIVIDUAL','TEAM')) — membedakan
--   Project Individu dan Project Team (keputusan alur v1.2).
--   Project yang sudah ada menjadi INDIVIDUAL. Untuk database
--   yang sudah berjalan, jalankan:
--     ALTER TABLE projects
--       ADD COLUMN kind VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL';
--     ALTER TABLE projects
--       ADD CONSTRAINT chk_project_kind
--       CHECK (kind IN ('INDIVIDUAL', 'TEAM'));
--
-- Perubahan besar dari v1 (single-tenant):
--   * Aplikasi menjadi multi-tenant ala monday.com.
--     Workspace adalah batas kepemilikan data: semua divisi,
--     proyek, dan tugas berada di dalam satu workspace.
--   * Role TIDAK LAGI global. Role melekat pada keanggotaan
--     dan disimpan sebagai baris di `workspace_roles`:
--     4 role bawaan sistem (OWNER, MANAGER, DIVISION_LEADER,
--     MEMBER) + role kustom yang dibuat Owner per workspace.
--     Izin tiap role disimpan di `role_permissions` dan
--     dipilih dari katalog izin sistem (lihat CHECK di
--     tabel tersebut). Menambah role baru TIDAK butuh
--     perubahan skema — cukup INSERT baris baru.
--     Tabel `roles` v1 (global) dihapus.
--   * ADMIN global dihapus sepenuhnya (keputusan §13.1).
--     Pengguna tidak lagi dibuat oleh admin; anggota bergabung
--     lewat undangan (tabel `invitations`).
--   * Login Google: `users.password` menjadi nullable,
--     tambah `google_id` + `auth_provider`.
--   * Bidang usaha (`industries`), saran proyek
--     (`project_templates`), dan template tugas
--     (`task_templates`).
--   * Satu akun hanya boleh MEMILIKI satu workspace
--     (UNIQUE pada workspaces.owner_id), tetapi boleh menjadi
--     anggota banyak workspace lain lewat undangan.
--   * Nama workspace BOLEH sama antar pengguna (keputusan §13.3).
--   * Nama divisi unik PER WORKSPACE, bukan global.
--   * Pembuat proyek otomatis menjadi Owner proyek
--     (projects.owner_id); Owner workspace maupun Manager yang
--     diundang dapat membuat proyek (keputusan §13.5).
--   * Undangan berlaku 7 hari dan dapat dikirim ulang
--     (keputusan §13.4).
--   * Role kustom (keputusan §13.7): Owner workspace boleh
--     membuat, mengedit, dan menghapus role kustom beserta
--     izinnya. Role bawaan sistem tidak dapat diubah/dihapus.
--
-- Migrasi data v1: data organisasi tunggal yang sudah ada
-- dipindahkan ke satu workspace awal ("Workspace Default")
-- dengan pemiliknya sebagai Owner. Migrasi tersebut dilakukan
-- lewat skrip migrasi Prisma, bukan file ini.
-- =========================================================

-- =========================================================
-- 1. USERS
-- =========================================================

CREATE TABLE users (
    id VARCHAR(26) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    -- NULL untuk akun yang hanya memakai Google.
    password VARCHAR(255),

    -- Akun Google: diisi saat register/login Google.
    google_id VARCHAR(255) UNIQUE,
    auth_provider VARCHAR(10) NOT NULL DEFAULT 'EMAIL',

    -- TRUE setelah pengguna menyelesaikan onboarding
    -- (membuat workspace). FALSE = baru register.
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT chk_auth_provider
        CHECK (auth_provider IN ('EMAIL', 'GOOGLE')),

    -- Akun email wajib punya password; akun Google wajib punya google_id.
    CONSTRAINT chk_auth_credentials
        CHECK (
            (auth_provider = 'GOOGLE' OR password IS NOT NULL)
            AND (auth_provider = 'EMAIL' OR google_id IS NOT NULL)
        )
);


-- =========================================================
-- 2. INDUSTRIES (bidang usaha)
-- =========================================================
-- Daftar bidang usaha untuk onboarding workspace.
-- Baris sistem (seed) punya created_by NULL.
-- Owner workspace boleh menambah bidang sendiri
-- (keputusan §13.2); baris tersebut punya created_by terisi.
-- UNIQUE(name, created_by): nama yang sama boleh dipakai
-- oleh pembuat yang berbeda (termasuk sistem vs owner).

-- Daftar bidang usaha untuk onboarding workspace.
-- Baris sistem (seed) punya created_by NULL.
-- Owner workspace boleh menambah bidang sendiri
-- (keputusan §13.2); baris tersebut punya created_by terisi.
-- UNIQUE(name, created_by): nama yang sama boleh dipakai
-- oleh pembuat yang berbeda (termasuk sistem vs owner).
CREATE TABLE industries (
    id VARCHAR(26) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,

    created_by VARCHAR(26),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_industry_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT uq_industry_name_creator
        UNIQUE (name, created_by)
);


-- =========================================================
-- 3. WORKSPACES
-- =========================================================
-- Satu workspace = satu perusahaan/organisasi.
-- owner_id UNIQUE: satu akun hanya boleh memiliki satu
-- workspace yang dibuatnya sendiri.
CREATE TABLE workspaces (
    id VARCHAR(26) PRIMARY KEY,
    name VARCHAR(150) NOT NULL,

    industry_id VARCHAR(26),

    owner_id VARCHAR(26) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_workspace_industry
        FOREIGN KEY (industry_id)
        REFERENCES industries(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_workspace_owner
        FOREIGN KEY (owner_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_workspace_owner
        UNIQUE (owner_id)
);


-- =========================================================
-- 4. WORKSPACE ROLES
-- =========================================================
-- Role per workspace.
-- workspace_id NULL + is_system TRUE = role bawaan sistem,
-- berlaku untuk semua workspace (OWNER, MANAGER,
-- DIVISION_LEADER, MEMBER). Role bawaan sistem tidak dapat
-- diubah atau dihapus.
-- workspace_id terisi + is_system FALSE = role kustom milik
-- satu workspace, dibuat/diedit/dihapus oleh Owner-nya.
-- Nama role unik per workspace.

CREATE TABLE workspace_roles (
    id VARCHAR(26) PRIMARY KEY,

    workspace_id VARCHAR(26),

    name VARCHAR(100) NOT NULL,
    description TEXT,

    is_system BOOLEAN NOT NULL DEFAULT FALSE,

    created_by VARCHAR(26),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_workspace_role_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_workspace_role_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT chk_workspace_role_system
        CHECK (
            (is_system = TRUE AND workspace_id IS NULL)
            OR (is_system = FALSE AND workspace_id IS NOT NULL)
        ),

    CONSTRAINT uq_workspace_role_name
        UNIQUE (workspace_id, name)
);


-- =========================================================
-- 5. ROLE PERMISSIONS
-- =========================================================
-- Izin yang dimiliki satu role, dipilih dari katalog izin
-- sistem di bawah (CHECK). Satu baris = satu izin.
-- Katalog izin (25 izin):
--   workspace.view, workspace.update, workspace.delete,
--   workspace.manage_divisions, workspace.manage_templates,
--   workspace.manage_industries,
--   member.invite, member.manage, member.view,
--   project.create, project.update, project.delete, project.view,
--   task.create, task.update, task.delete, task.delegate,
--   task.update_status, task.view,
--   attachment.upload, attachment.delete,
--   comment.create,
--   dashboard.view, analytics.view, history.view
-- Menambah izin BARU ke katalog adalah perubahan skema;
-- membuat role baru dengan izin yang sudah ada TIDAK butuh
-- perubahan skema (cukup INSERT).
CREATE TABLE role_permissions (
    id VARCHAR(26) PRIMARY KEY,

    role_id VARCHAR(26) NOT NULL,
    permission VARCHAR(50) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_role_permission_role
        FOREIGN KEY (role_id)
        REFERENCES workspace_roles(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_role_permission_catalog
        CHECK (
            permission IN (
                'workspace.view',
                'workspace.update',
                'workspace.delete',
                'workspace.manage_divisions',
                'workspace.manage_templates',
                'workspace.manage_industries',
                'member.invite',
                'member.manage',
                'member.view',
                'project.create',
                'project.update',
                'project.delete',
                'project.view',
                'task.create',
                'task.update',
                'task.delete',
                'task.delegate',
                'task.update_status',
                'task.view',
                'attachment.upload',
                'attachment.delete',
                'comment.create',
                'dashboard.view',
                'analytics.view',
                'history.view'
            )
        ),

    CONSTRAINT uq_role_permission
        UNIQUE (role_id, permission)
);


-- =========================================================
-- 6. WORKSPACE MEMBERSHIPS
-- =========================================================
-- Keanggotaan + role PER WORKSPACE.
-- role_id merujuk ke workspace_roles: role bawaan sistem
-- (workspace_id NULL) atau role kustom milik workspace ini.
-- Aplikasi wajib memeriksa bahwa role kustom yang dipakai
-- memang milik workspace yang bersangkutan.
-- Saat workspace dibuat, aplikasi membuat satu baris
-- membership dengan role OWNER sistem untuk pembuatnya.
-- Tepat satu OWNER per workspace ditegakkan aplikasi
-- (role OWNER sistem hanya diberikan saat pembuatan
-- workspace; perubahan role yang akan menciptakan OWNER
-- kedua ditolak). Undangan yang diterima juga membuat
-- satu baris di sini.
CREATE TABLE workspace_memberships (
    id VARCHAR(26) PRIMARY KEY,

    workspace_id VARCHAR(26) NOT NULL,
    user_id VARCHAR(26) NOT NULL,

    role_id VARCHAR(26) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_membership_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_membership_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_membership_role
        FOREIGN KEY (role_id)
        REFERENCES workspace_roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_membership_workspace_user
        UNIQUE (workspace_id, user_id)
);


-- =========================================================
-- 7. DIVISIONS
-- =========================================================
-- Divisi berada di dalam satu workspace.
-- Nama divisi unik PER WORKSPACE (bukan global):
-- dua workspace boleh sama-sama punya divisi "IT".
CREATE TABLE divisions (
    id VARCHAR(26) PRIMARY KEY,

    workspace_id VARCHAR(26) NOT NULL,

    name VARCHAR(100) NOT NULL,
    leader_id VARCHAR(26),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_division_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_division_leader
        FOREIGN KEY (leader_id)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT uq_division_name_per_workspace
        UNIQUE (workspace_id, name)
);


-- =========================================================
-- 8. PROJECT TEMPLATES (saran proyek per bidang usaha)
-- =========================================================
-- workspace_id NULL = template bawaan sistem (berlaku untuk
-- semua workspace, dikaitkan ke satu bidang usaha).
-- workspace_id terisi = template kustom milik satu workspace,
-- dibuat/diedit oleh Owner-nya (keputusan §13.6).
CREATE TABLE project_templates (
    id VARCHAR(26) PRIMARY KEY,

    industry_id VARCHAR(26),
    workspace_id VARCHAR(26),

    name VARCHAR(150) NOT NULL,
    description TEXT,

    created_by VARCHAR(26),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_project_template_industry
        FOREIGN KEY (industry_id)
        REFERENCES industries(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_project_template_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_project_template_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL
);


-- =========================================================
-- 9. PROJECTS
-- =========================================================
-- owner_id = pembuat proyek = Owner proyek.
-- project_template_id terisi bila proyek dibuat dari
-- sebuah template (saran proyek).
CREATE TABLE projects (
    id VARCHAR(26) PRIMARY KEY,

    workspace_id VARCHAR(26) NOT NULL,

    name VARCHAR(150) NOT NULL,
    description TEXT,
    deadline TIMESTAMPTZ,

    owner_id VARCHAR(26) NOT NULL,
    industry_id VARCHAR(26),
    project_template_id VARCHAR(26),
    kind VARCHAR(20) NOT NULL DEFAULT 'INDIVIDUAL',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_project_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_project_owner
        FOREIGN KEY (owner_id)
        REFERENCES users(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_project_industry
        FOREIGN KEY (industry_id)
        REFERENCES industries(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_project_template
        FOREIGN KEY (project_template_id)
        REFERENCES project_templates(id)
        ON DELETE SET NULL

    CONSTRAINT chk_project_kind
        CHECK (kind IN ('INDIVIDUAL', 'TEAM'))
);


-- =========================================================
-- 10. TASK TEMPLATES (template tugas per jenis proyek)
-- =========================================================
-- Satu project_template punya banyak task_template.
-- parent_template_id NULL = tugas utama template;
-- berisi ID task_template = subtugas template.
-- sort_order menentukan urutan tampil template.
CREATE TABLE task_templates (
    id VARCHAR(26) PRIMARY KEY,

    project_template_id VARCHAR(26) NOT NULL,

    parent_template_id VARCHAR(26),

    title VARCHAR(200) NOT NULL,
    description TEXT,

    priority VARCHAR(10) NOT NULL DEFAULT 'P3',
    sort_order INTEGER NOT NULL DEFAULT 0,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_task_template_project
        FOREIGN KEY (project_template_id)
        REFERENCES project_templates(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_template_parent
        FOREIGN KEY (parent_template_id)
        REFERENCES task_templates(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_task_template_priority
        CHECK (
            priority IN (
                'P1',
                'P2',
                'P3'
            )
        )
);


-- =========================================================
-- 11. TASKS
-- =========================================================
-- Denormalisasi dari projects.workspace_id agar setiap
-- query tugas dapat difilter langsung per workspace
-- (isolasi data antar workspace).
CREATE TABLE tasks (
    id VARCHAR(26) PRIMARY KEY,

    -- Denormalisasi dari projects.workspace_id agar setiap
    -- query tugas dapat difilter langsung per workspace
    -- (isolasi data antar workspace).
    workspace_id VARCHAR(26) NOT NULL,

    project_id VARCHAR(26) NOT NULL,

    -- NULL = task utama
    -- berisi ID task = subtask
    parent_task_id VARCHAR(26),

    title VARCHAR(200) NOT NULL,
    description TEXT,

    status VARCHAR(30) NOT NULL DEFAULT 'ASSIGNED',

    priority VARCHAR(10) NOT NULL DEFAULT 'P3',

    deadline TIMESTAMPTZ,

    -- Task ditujukan ke divisi
    division_id VARCHAR(26),

    -- Task ditujukan langsung ke user
    assignee_id VARCHAR(26),

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_task_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_parent
        FOREIGN KEY (parent_task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_task_division
        FOREIGN KEY (division_id)
        REFERENCES divisions(id)
        ON DELETE SET NULL,

    CONSTRAINT fk_task_assignee
        FOREIGN KEY (assignee_id)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT chk_task_status
        CHECK (
            status IN (
                'BACKLOG',
                'ASSIGNED',
                'IN_PROGRESS',
                'REVIEW',
                'COMPLETED',
                'BLOCKED',
                'CANCELLED'
            )
        ),

    CONSTRAINT chk_task_priority
        CHECK (
            priority IN (
                'P1',
                'P2',
                'P3'
            )
        )
);


-- =========================================================
-- 12. TASK HISTORY
-- =========================================================

CREATE TABLE task_history (
    id VARCHAR(26) PRIMARY KEY,

    task_id VARCHAR(26) NOT NULL,
    user_id VARCHAR(26) NOT NULL,

    action VARCHAR(50) NOT NULL,

    old_status VARCHAR(30),
    new_status VARCHAR(30),

    description TEXT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_history_task
        FOREIGN KEY (task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_history_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- =========================================================
-- 13. TASK ATTACHMENTS
-- =========================================================

CREATE TABLE task_attachments (
    id VARCHAR(26) PRIMARY KEY,

    task_id VARCHAR(26) NOT NULL,

    uploaded_by VARCHAR(26) NOT NULL,

    file_name VARCHAR(255) NOT NULL,

    file_url TEXT NOT NULL,

    file_type VARCHAR(100),

    file_size BIGINT,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_attachment_task
        FOREIGN KEY (task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_attachment_user
        FOREIGN KEY (uploaded_by)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- =========================================================
-- 14. TASK COMMENTS
-- =========================================================

CREATE TABLE task_comments (
    id VARCHAR(26) PRIMARY KEY,

    task_id VARCHAR(26) NOT NULL,
    user_id VARCHAR(26) NOT NULL,

    content TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_comment_task
        FOREIGN KEY (task_id)
        REFERENCES tasks(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_comment_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE
);


-- =========================================================
-- 15. INVITATIONS (undangan lewat email)
-- =========================================================
-- project_id NULL = undangan ke workspace (role MEMBER
-- atau DIVISION_LEADER di tingkat workspace).
-- project_id terisi = undangan ke satu proyek tertentu.
-- role_id merujuk ke workspace_roles. Role OWNER sistem
-- tidak dapat diundang (diperiksa aplikasi); role yang
-- masih dipakai undangan pending tidak dapat dihapus
-- (ON DELETE RESTRICT).
-- expires_at = created_at + 7 hari. Undangan dapat dikirim
-- ulang: pengiriman ulang membuat token baru dengan
-- expires_at baru (baris lama ditandai EXPIRED).
CREATE TABLE invitations (
    id VARCHAR(26) PRIMARY KEY,

    workspace_id VARCHAR(26) NOT NULL,
    project_id VARCHAR(26),

    email VARCHAR(255) NOT NULL,
    role_id VARCHAR(26) NOT NULL,

    invited_by VARCHAR(26) NOT NULL,

    token VARCHAR(64) NOT NULL UNIQUE,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    expires_at TIMESTAMPTZ NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_invitation_workspace
        FOREIGN KEY (workspace_id)
        REFERENCES workspaces(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_invitation_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_invitation_role
        FOREIGN KEY (role_id)
        REFERENCES workspace_roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_invitation_inviter
        FOREIGN KEY (invited_by)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT chk_invitation_status
        CHECK (
            status IN (
                'PENDING',
                'ACCEPTED',
                'EXPIRED',
                'DECLINED'
            )
        )
);


-- =========================================================
-- 16. PROJECT MEMBERS (anggota proyek saja)
-- =========================================================
-- Anggota proyek yang diundang lewat undangan proyek
-- (`invitations.project_id` terisi). Mereka BUKAN anggota
-- workspace: tidak melihat workspace, divisi, atau proyek
-- lain — hanya proyek ini, dengan izin dari role yang
-- tercantum pada undangan (role workspace_roles yang sama,
-- ON DELETE RESTRICT seperti invitations).
-- Owner proyek TIDAK butuh baris di sini: ia anggota
-- workspace dan mengakses proyek lewat keanggotaan
-- workspace-nya. Proyek dihapus -> anggotanya ikut terhapus
-- (ON DELETE CASCADE); user dihapus -> barisnya terhapus.

CREATE TABLE project_members (
    id VARCHAR(26) PRIMARY KEY,

    project_id VARCHAR(26) NOT NULL,
    user_id VARCHAR(26) NOT NULL,
    role_id VARCHAR(26) NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT fk_project_member_project
        FOREIGN KEY (project_id)
        REFERENCES projects(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_project_member_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_project_member_role
        FOREIGN KEY (role_id)
        REFERENCES workspace_roles(id)
        ON DELETE RESTRICT,

    CONSTRAINT uq_project_member
        UNIQUE (project_id, user_id)
);


-- =========================================================
-- 17. INDEX
-- =========================================================

CREATE INDEX idx_users_google_id
ON users(google_id);

CREATE INDEX idx_users_auth_provider
ON users(auth_provider);

CREATE INDEX idx_workspaces_owner_id
ON workspaces(owner_id);

CREATE INDEX idx_workspaces_industry_id
ON workspaces(industry_id);

CREATE INDEX idx_workspace_roles_workspace_id
ON workspace_roles(workspace_id);

CREATE INDEX idx_role_permissions_role_id
ON role_permissions(role_id);

CREATE INDEX idx_memberships_workspace_id
ON workspace_memberships(workspace_id);

CREATE INDEX idx_memberships_user_id
ON workspace_memberships(user_id);

CREATE INDEX idx_memberships_role_id
ON workspace_memberships(role_id);

CREATE INDEX idx_divisions_workspace_id
ON divisions(workspace_id);

CREATE INDEX idx_project_templates_industry_id
ON project_templates(industry_id);

CREATE INDEX idx_project_templates_workspace_id
ON project_templates(workspace_id);

CREATE INDEX idx_projects_workspace_id
ON projects(workspace_id);

CREATE INDEX idx_projects_owner_id
ON projects(owner_id);

CREATE INDEX idx_task_templates_project_id
ON task_templates(project_template_id);

CREATE INDEX idx_task_templates_parent_id
ON task_templates(parent_template_id);

CREATE INDEX idx_tasks_workspace_id
ON tasks(workspace_id);

CREATE INDEX idx_tasks_project_id
ON tasks(project_id);

CREATE INDEX idx_tasks_parent_task_id
ON tasks(parent_task_id);

CREATE INDEX idx_tasks_division_id
ON tasks(division_id);

CREATE INDEX idx_tasks_assignee_id
ON tasks(assignee_id);

CREATE INDEX idx_tasks_status
ON tasks(status);

CREATE INDEX idx_tasks_deadline
ON tasks(deadline);

CREATE INDEX idx_task_history_task_id
ON task_history(task_id);

CREATE INDEX idx_task_history_user_id
ON task_history(user_id);

CREATE INDEX idx_task_attachments_task_id
ON task_attachments(task_id);

CREATE INDEX idx_task_comments_task_id
ON task_comments(task_id);

CREATE INDEX idx_task_comments_user_id
ON task_comments(user_id);

CREATE INDEX idx_invitations_workspace_id
ON invitations(workspace_id);

CREATE INDEX idx_invitations_role_id
ON invitations(role_id);

CREATE INDEX idx_invitations_token
ON invitations(token);

CREATE INDEX idx_invitations_email
ON invitations(email);

CREATE INDEX idx_invitations_status
ON invitations(status);

CREATE INDEX idx_project_members_project_id
ON project_members(project_id);

CREATE INDEX idx_project_members_user_id
ON project_members(user_id);


-- =========================================================
-- 18. UPDATED_AT TRIGGER
-- =========================================================

CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;


CREATE TRIGGER trigger_users_updated_at
BEFORE UPDATE ON users
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_industries_updated_at
BEFORE UPDATE ON industries
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_workspaces_updated_at
BEFORE UPDATE ON workspaces
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_workspace_roles_updated_at
BEFORE UPDATE ON workspace_roles
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_memberships_updated_at
BEFORE UPDATE ON workspace_memberships
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_divisions_updated_at
BEFORE UPDATE ON divisions
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_project_templates_updated_at
BEFORE UPDATE ON project_templates
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_projects_updated_at
BEFORE UPDATE ON projects
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_task_templates_updated_at
BEFORE UPDATE ON task_templates
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_tasks_updated_at
BEFORE UPDATE ON tasks
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_task_comments_updated_at
BEFORE UPDATE ON task_comments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_invitations_updated_at
BEFORE UPDATE ON invitations
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

CREATE TRIGGER trigger_task_comments_updated_at
BEFORE UPDATE ON task_comments
FOR EACH ROW
EXECUTE FUNCTION update_updated_at();

-- =========================================================
-- 19. SEED — DATA SISTEM (contoh)
-- =========================================================
-- Baris-baris di bawah ini di-seed oleh aplikasi saat
-- pertama kali berjalan. Owner workspace boleh menambah
-- bidang usaha dan role kustom sendiri lewat API; baris
-- tambahannya menyimpan created_by = id owner.
--
-- A. Bidang usaha sistem:
-- INSERT INTO industries (id, name, description) VALUES
--   ('ind_software', 'Software House', 'Pengembangan perangkat lunak dan layanan IT'),
--   ('ind_pendidikan', 'Pendidikan', 'Sekolah, kampus, dan lembaga kursus'),
--   ('ind_kesehatan', 'Kesehatan', 'Klinik, rumah sakit, dan layanan kesehatan'),
--   ('ind_retail', 'Retail', 'Toko, distribusi, dan perdagangan'),
--   ('ind_manufaktur', 'Manufaktur', 'Pabrik dan produksi barang'),
--   ('ind_jasa', 'Jasa', 'Konsultan, agensi, dan layanan profesional'),
--   ('ind_lainnya', 'Lainnya', 'Bidang usaha lain')
-- ON CONFLICT DO NOTHING;
--
-- B. Role bawaan sistem (is_system TRUE, workspace_id NULL):
-- INSERT INTO workspace_roles (id, workspace_id, name, description, is_system) VALUES
--   ('role_owner', NULL, 'OWNER', 'Pemilik workspace/proyek', TRUE),
--   ('role_manager', NULL, 'MANAGER', 'Mengelola proyek dan tugas', TRUE),
--   ('role_leader', NULL, 'DIVISION_LEADER', 'Mengelola tugas dan anggota dalam divisinya', TRUE),
--   ('role_member', NULL, 'MEMBER', 'Mengerjakan tugas yang diberikan', TRUE)
-- ON CONFLICT DO NOTHING;
--
-- C. Izin role bawaan sistem:
-- OWNER — semua 25 izin katalog.
-- INSERT INTO role_permissions (id, role_id, permission)
-- SELECT 'rp_owner_' || ROW_NUMBER() OVER (), 'role_owner', p
-- FROM (VALUES ('workspace.view'), ('workspace.update'), ('workspace.delete'),
--   ('workspace.manage_divisions'), ('workspace.manage_templates'),
--   ('workspace.manage_industries'), ('member.invite'), ('member.manage'), ('member.view'),
--   ('project.create'), ('project.update'), ('project.delete'), ('project.view'),
--   ('task.create'), ('task.update'), ('task.delete'), ('task.delegate'),
--   ('task.update_status'), ('task.view'),
--   ('attachment.upload'), ('attachment.delete'), ('comment.create'),
--   ('dashboard.view'), ('analytics.view'), ('history.view')) AS t(p)
-- ON CONFLICT DO NOTHING;
--
-- MANAGER — proyek + tugas + lampiran + komentar + dashboard:
-- INSERT INTO role_permissions (id, role_id, permission)
-- SELECT 'rp_manager_' || ROW_NUMBER() OVER (), 'role_manager', p
-- FROM (VALUES ('workspace.view'), ('member.view'),
--   ('project.create'), ('project.update'), ('project.delete'), ('project.view'),
--   ('task.create'), ('task.delegate'), ('task.update_status'), ('task.view'),
--   ('attachment.upload'), ('attachment.delete'), ('comment.create'),
--   ('dashboard.view'), ('analytics.view'), ('history.view')) AS t(p)
-- ON CONFLICT DO NOTHING;
--
-- DIVISION_LEADER — tugas divisinya + undang anggota ke divisinya:
-- INSERT INTO role_permissions (id, role_id, permission)
-- SELECT 'rp_leader_' || ROW_NUMBER() OVER (), 'role_leader', p
-- FROM (VALUES ('workspace.view'), ('member.view'),
--   ('task.create'), ('task.update'), ('task.delete'), ('task.delegate'), ('task.update_status'),
--   ('attachment.upload'), ('attachment.delete'), ('comment.create'),
--   ('member.invite'), ('dashboard.view'), ('history.view')) AS t(p)
-- ON CONFLICT DO NOTHING;
--
-- MEMBER — mengerjakan tugas sendiri:
-- INSERT INTO role_permissions (id, role_id, permission)
-- SELECT 'rp_member_' || ROW_NUMBER() OVER (), 'role_member', p
-- FROM (VALUES ('workspace.view'), ('member.view'),
--   ('task.update_status'), ('task.view'),
--   ('attachment.upload'), ('comment.create'),
--   ('dashboard.view'), ('history.view')) AS t(p)
-- ON CONFLICT DO NOTHING;
