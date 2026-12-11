import { strict as assert } from 'node:assert';
import { describe, it } from 'node:test';
import {
  buildPaginationMeta,
  offsetOf,
  parsePagination,
} from '../src/utils/pagination';

describe('parsePagination', () => {
  it('memakai nilai default page 1 dan limit 10 bila query kosong', () => {
    assert.deepEqual(parsePagination({}), { page: 1, limit: 10 });
  });

  it('membaca page dan limit dari query string', () => {
    assert.deepEqual(
      parsePagination({ page: '3', limit: '25' }),
      { page: 3, limit: 25 },
    );
  });

  it('membatasi limit maksimal 100 (boundary case)', () => {
    assert.deepEqual(
      parsePagination({ page: '1', limit: '200' }),
      { page: 1, limit: 100 },
    );
  });

  it('menolak page negatif menjadi 1 (negative case)', () => {
    assert.deepEqual(
      parsePagination({ page: '-5', limit: '10' }),
      { page: 1, limit: 10 },
    );
  });

  it('menolak limit negatif menjadi 1 (negative case)', () => {
    assert.deepEqual(
      parsePagination({ page: '2', limit: '-3' }),
      { page: 2, limit: 1 },
    );
  });

  it('jatuh ke nilai default bila query bukan angka', () => {
    assert.deepEqual(
      parsePagination({ page: 'abc', limit: 'xyz' }),
      { page: 1, limit: 10 },
    );
  });
});

describe('buildPaginationMeta', () => {
  it('menghitung totalPages membulat ke atas', () => {
    assert.deepEqual(buildPaginationMeta(1, 10, 95), {
      page: 1,
      limit: 10,
      total: 95,
      totalPages: 10,
    });
  });

  it('totalPages minimal 1 bila data kosong', () => {
    assert.equal(buildPaginationMeta(1, 10, 0).totalPages, 1);
  });
});

describe('offsetOf', () => {
  it('offset halaman pertama adalah 0', () => {
    assert.equal(offsetOf(1, 10), 0);
  });

  it('offset halaman ketiga dengan limit 10 adalah 20', () => {
    assert.equal(offsetOf(3, 10), 20);
  });
});
