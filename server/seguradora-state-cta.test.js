import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = dirname(fileURLToPath(import.meta.url));
const page = readFileSync(join(root, '../src/pages/SeguradoraPage.tsx'), 'utf8');
const panel = readFileSync(join(root, '../src/components/SeguradoraTelemetryPanel.tsx'), 'utf8');

test('seguradora case empty offers clear filters and is not error', () => {
  const start = page.indexOf('data-seguradora-cases-empty');
  assert.ok(start >= 0, 'empty shell');
  const slice = page.slice(start, start + 1400);
  assert.ok(slice.includes('data-seguradora-cases-clear'), 'clear CTA');
  assert.ok(slice.includes('Limpar busca e filtros'), 'clear label');
  assert.equal(slice.includes('data-seguradora-templates-error'), false, 'templates error not inside cases empty');
});

test('seguradora templates error has retry and list is not replaced by a spinner', () => {
  assert.ok(page.includes('data-seguradora-templates-error'), 'templates error');
  assert.ok(page.includes('data-seguradora-templates-retry'), 'retry');
  assert.ok(page.includes('loadTemplates()'), 'retry reloads templates');
  assert.equal(page.includes('Carregando equipes…'), false, 'no blocking spinner copy');
});

test('seguradora telemetry separates empty, error and delayed loading', () => {
  assert.ok(panel.includes('data-seguradora-telemetry-error'), 'error shell');
  assert.ok(panel.includes('data-seguradora-telemetry-empty'), 'empty shell');
  assert.ok(panel.includes('data-seguradora-telemetry-loading'), 'loading shell');
  assert.ok(panel.includes('data-seguradora-telemetry-retry'), 'retry');
  const emptyAt = panel.indexOf('data-seguradora-telemetry-empty');
  const emptySlice = panel.slice(emptyAt, emptyAt + 700);
  assert.equal(emptySlice.includes('data-seguradora-telemetry-error'), false, 'error not inside empty');
});
