/**
 * Seed manual data sistem: `pnpm seed`
 * Idempotent: baris yang sudah ada dilewati.
 */
import { seedSystemData } from '../src/utils/seed.js';

seedSystemData()
  .then((result) => {
    globalThis.console.log(
      `Seed selesai: ${result.industries} industri, ${result.roles} role, ${result.permissions} izin, ${result.templates} template proyek, ${result.taskTemplates} template tugas ditambahkan`,
    );
    process.exit(0);
  })
  .catch((error: unknown) => {
    globalThis.console.error('Seed gagal:', error);
    process.exit(1);
  });
