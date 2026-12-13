import { IndustryRepository } from '../repositories/industry-repository.js';
import {
  AuthorizationError,
  InvariantError,
  NotFoundError,
} from '../../../exceptions/index.js';
import { buildPaginationMeta, offsetOf } from '../../../utils/pagination.js';
import { hasAnyWorkspace, hasPermissionAnywhere } from '../../../utils/permissions.js';
import {
  CACHE_TTL,
  getOrSet,
  invalidateCache,
} from '../../../utils/cache.js';
import type { CreateIndustryInput } from '../validator/schema.js';

/**
 *
 */
function toIndustryResponse(row: {
  id: string;
  name: string;
  description: string | null;
  createdBy: string | null;
}) {
  return {
    id: row.id,
    name: row.name,
    description: row.description,
    is_system: row.createdBy === null,
  };
}

export const IndustryService = {
  async listIndustries(query: {
    page: number;
    limit: number;
    search?: string | undefined;
  }) {
    // Daftar industri di-cache read-through (TTL singkat); kunci
    // memuat page/limit/search supaya tiap variasi punya entrinya
    // sendiri. Tanpa REDIS_URL, getOrSet langsung memanggil loader.
    const key =
      `industries:list:page:${query.page}:limit:${query.limit}` +
      `:search:${query.search ?? ''}`;
    return getOrSet(key, CACHE_TTL.industries, async () => {
      const [rows, total] = await Promise.all([
        IndustryRepository.list({
          search: query.search,
          limit: query.limit,
          offset: offsetOf(query.page, query.limit),
        }),
        IndustryRepository.count({ search: query.search }),
      ]);
      return {
        items: rows.map(toIndustryResponse),
        pagination: buildPaginationMeta(query.page, query.limit, total),
      };
    });
  },

  async createIndustry(userId: string, input: CreateIndustryInput) {
    // Izin dicek terhadap SALAH SATU workspace yang diikuti pemanggil
    // (spec §9.2: industri bersifat global, tidak terikat satu workspace).
    // Pengecualian: pemanggil yang belum mengikuti workspace apa pun
    // sedang membuat workspace pertamanya — ia belum BISA memiliki
    // izin workspace apa pun (izin baru didapat setelah menjadi
    // Owner), jadi pembuatan bidang usaha diizinkan di sini.
    // Sebaliknya, pemanggil yang sudah mengikuti workspace tapi
    // rolenya tidak punya izin ini tetap ditolak.
    const allowed = await hasPermissionAnywhere(
      userId,
      'workspace.manage_industries',
    );
    if (!allowed && (await hasAnyWorkspace(userId))) {
      throw new AuthorizationError('Tidak memiliki permission', 'FORBIDDEN');
    }

    // Nama boleh sama antar pemilik, tapi tidak untuk pemilik yang sama.
    const existing = await IndustryRepository.findByNameAndCreator(
      input.name,
      userId,
    );
    if (existing) {
      throw new InvariantError(
        'Nama bidang usaha sudah ada untuk pemilik yang sama',
        'RESOURCE_CONFLICT',
      );
    }

    const created = await IndustryRepository.create({
      name: input.name,
      description: input.description,
      createdBy: userId,
    });
    // Industri bertambah -> daftar industri yang ter-cache
    // kedaluwarsa (best-effort, tidak pernah throw).
    await invalidateCache('industries:list:');
    return toIndustryResponse(created);
  },

  async getProjectSuggestions(industryId: string) {
    const industry = await IndustryRepository.findById(industryId);
    if (!industry) {
      throw new NotFoundError(
        'Bidang usaha tidak ditemukan',
        'INDUSTRY_NOT_FOUND',
      );
    }
    const templates =
      await IndustryRepository.findSystemTemplatesByIndustry(industryId);
    return templates.map((t) => ({
      id: t.id,
      name: t.name,
      description: t.description,
      industry: { id: industry.id, name: industry.name },
    }));
  },
};
