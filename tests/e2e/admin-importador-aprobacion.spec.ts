import { expect, test, type Page } from 'playwright/test';
import { interceptarApi, manejarSesion, responder } from './support/api';

const admin = {
  id_usuario: 1,
  nombre: 'Admin',
  apellido: null,
  email: 'admin@example.test',
  telefono: '+59170000000',
  avatarUrl: null,
  rol: 'ADMIN',
  estado: 'Activo',
  emailVerificado: true,
  telefonoVerificado: false,
};

const now = '2026-01-01T00:00:00.000Z';
const fingerprint = `sha256:${'a'.repeat(64)}`;

function propuesta() {
  return {
    schemaVersion: '1.0',
    generatedAt: now,
    sourceMessageId: 'msg_1',
    product: {
      name: 'Globo látex rojo',
      shortDescription: 'Globo rojo',
      editedName: null,
      editedShortDescription: null,
      brand: null,
      editedBrand: null,
      description: null,
      editedDescription: null,
      source: 'agent_inference',
      confidence: 'high',
      category: {
        name: 'Látex Estándar',
        slug: 'latex-estandar',
        idCategoria: 22,
        exists: true,
        status: 'accepted',
        mergeStatus: 'unchanged',
        reason: null,
        dependency: null,
      },
      reason: 'Visible en la foto.',
      status: 'accepted',
      mergeStatus: 'unchanged',
      pendingSuggestion: null,
    },
    variantAxis: {
      attributeName: 'Color',
      attributeExists: true,
      catalogAttributeId: 1,
      noVariantsConfirmed: false,
      source: 'agent_inference',
      confidence: 'high',
      reason: 'Diferencia por color.',
      status: 'accepted',
      mergeStatus: 'unchanged',
      pendingSuggestion: null,
    },
    attributes: [
      {
        id: 'attr_1',
        name: 'Color',
        value: 'Rojo',
        type: 'TEXTO',
        status: 'accepted',
        confidence: 'high',
        source: 'image_analysis',
        reason: 'Visible.',
        existing: true,
        attributeExists: true,
        valueExists: true,
        attributeActive: true,
        valueActive: true,
        catalogAttributeId: 1,
        catalogValueId: 11,
        catalogAttributeName: 'Color',
        typeMismatch: false,
        editedName: null,
        editedValue: null,
        pendingSuggestion: null,
        mergeStatus: 'unchanged',
        createdAt: now,
        updatedAt: now,
      },
    ],
    variants: [
      {
        id: 'var_1',
        name: 'Rojo',
        differentiators: [
          {
            attribute: 'Color',
            value: 'Rojo',
            attributeExists: true,
            valueExists: true,
            catalogAttributeId: 1,
            catalogValueId: 11,
            typeMismatch: false,
          },
        ],
        reason: 'Visible.',
        status: 'accepted',
        mergeStatus: 'unchanged',
        complete: true,
        missing: [],
        editedName: null,
        editedDifferentiators: null,
        pendingSuggestion: null,
        order: 1,
        source: 'image_analysis',
        confidence: 'high',
        createdAt: now,
        updatedAt: now,
      },
    ],
    presentations: [
      {
        id: 'pres_1',
        name: 'Unidad',
        unitsReference: 1,
        minimum: 1,
        step: 1,
        reason: 'Venta por unidad.',
        status: 'accepted',
        mergeStatus: 'unchanged',
        complete: true,
        missing: [],
        order: 1,
        principal: true,
        source: 'agent_inference',
        confidence: 'medium',
        pendingSuggestion: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    unknowns: [],
    validation: { valid: true, errors: [], warnings: [], checkedAt: now },
  };
}

function fichaState(status: 'not_approved' | 'approved' | 'outdated') {
  return {
    completeness: {
      status: 'complete',
      missing: [],
      blockers: [],
      critical: {
        productName: true,
        category: true,
        variantAxis: true,
        variants: true,
        presentations: true,
      },
    },
    quality: {
      counts: { inferred: 0, suggested: 0, accepted: 4, edited: 0, rejected: 0 },
      items: [],
      hasInferred: false,
      hasSuggested: false,
    },
    approval: {
      status,
      currentFingerprint: fingerprint,
      snapshotId: status === 'approved' ? 'snap_1' : null,
      approvedFingerprint: status === 'not_approved' ? null : fingerprint,
      approvedAt: status === 'not_approved' ? null : now,
      approvedBy:
        status === 'not_approved' ? null : { idUsuario: 1, email: 'admin@example.test' },
      canApprove: status !== 'approved',
      blockingReasons: [],
    },
    preparation: {
      status:
        status === 'approved'
          ? 'approved'
          : status === 'outdated'
            ? 'outdated'
            : 'ready_for_approval',
      hasProposal: true,
      isEditable: true,
    },
  };
}

function borrador() {
  return {
    id: 'imp_1',
    name: 'Globo rojo',
    initialMessage: 'Globo rojo de látex',
    status: 'idle',
    createdAt: now,
    updatedAt: now,
    revision: 3,
    sessionId: 'ses_1',
    sessionAgent: 'agent',
    sessionModel: 'model',
    sessionRebuilt: false,
    messages: [],
    attachments: [],
    proposals: [],
    structuredProposal: propuesta(),
    proposalMeta: {
      schemaVersion: '1.0',
      lastGeneratedAt: now,
      lastSourceMessageId: 'msg_1',
      lastError: null,
      lastWarnings: [],
      attempts: 0,
    },
    fichaApproval: {
      status: 'not_approved',
      currentSnapshotId: null,
      approvedFingerprint: null,
      approvedAt: null,
      approvedBy: null,
    },
    approvedSnapshots: [],
    decisionHistory: [],
    fichaState: fichaState('not_approved'),
    activeRunId: null,
    lastError: null,
  };
}

const openCodeStatus = {
  enabled: true,
  managed: true,
  connected: true,
  starting: false,
  version: '1',
  agent: 'agent',
  model: 'provider/model',
  modelAvailable: true,
  vision: true,
  workspaceName: 'workspace',
  lastError: null,
};

async function preparar(
  page: Page,
  onRequest?: (ruta: string, metodo: string, body: unknown) => unknown,
) {
  let draft = borrador();
  const captured: Array<{ ruta: string; metodo: string; body: unknown }> = [];
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    const body = route.request().postDataJSON?.() ?? null;
    captured.push({ ruta, metodo, body });
    if (onRequest) {
      const response = onRequest(ruta, metodo, body);
      if (response !== undefined) {
        await responder(route, response);
        return true;
      }
    }
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            idCategoria: 22,
            name: 'Látex Estándar',
            slug: 'latex-estandar',
            path: 'Globos > Látex Estándar',
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/attributes') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            id: 'imp_1',
            name: draft.name,
            status: 'idle',
            createdAt: now,
            updatedAt: now,
            messageCount: 0,
            attachmentCount: 0,
            hasSession: true,
            approvalStatus: 'not_approved',
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/approve') && metodo === 'POST') {
      draft = {
        ...draft,
        revision: 4,
        fichaApproval: {
          status: 'approved',
          currentSnapshotId: 'snap_1',
          approvedFingerprint: fingerprint,
          approvedAt: now,
          approvedBy: { idUsuario: 1, email: 'admin@example.test' },
        },
        approvedSnapshots: [
          {
            id: 'snap_1',
            preparationId: 'imp_1',
            version: 1,
            fingerprint,
            createdAt: now,
            approvedBy: { idUsuario: 1, email: 'admin@example.test' },
            status: 'approved',
            ficha: propuesta(),
            canonicalData: {},
          },
        ],
        decisionHistory: [
          {
            id: 'hist_1',
            at: now,
            action: 'ficha_approved',
            section: 'ficha',
            entityId: 'snap_1',
            status: 'approved',
            detail: 'Ficha aprobada',
          },
        ],
        fichaState: fichaState('approved'),
      };
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/generate') && metodo === 'POST') {
      await responder(route, { data: { runId: 'run_1' } }, 201);
      return true;
    }
    return false;
  });
  return { captured, getDraft: () => draft };
}

test('admin revisa el estado de la ficha, aprueba con confirmación y solicita regeneración parcial', async ({
  page,
}) => {
  const { captured } = await preparar(page);
  await page.goto('/admin/importador/imp_1');
  await expect(page).toHaveURL(/\/admin\/importador\/imp_1$/);

  await page.getByRole('button', { name: /Propuesta/ }).click();
  await expect(page.getByRole('heading', { name: 'Estado de la ficha' })).toBeVisible();
  await expect(page.getByText('Completa', { exact: true })).toBeVisible();
  await expect(page.getByText('Lista para aprobar', { exact: true })).toBeVisible();
  await expect(page.getByText('Sin aprobar', { exact: true })).toBeVisible();
  await expect(page.getByText(fingerprint)).toBeHidden();

  await page.getByLabel('Regenerar sección').selectOption('presentations');
  await page.getByLabel('Instrucción (opcional)').fill('Solo cajas de 10 y 50 unidades.');
  await page.getByRole('button', { name: 'Regenerar', exact: true }).click();
  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/proposals/generate'))?.body,
    )
    .toEqual({
      attachmentIds: [],
      scope: 'presentations',
      instruction: 'Solo cajas de 10 y 50 unidades.',
    });

  await page.getByRole('button', { name: 'Aprobar ficha', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Aprobar ficha de producto' })).toBeVisible();
  await expect(page.getByText(/snapshot versionado e inmutable/)).toBeVisible();
  await page.getByRole('button', { name: 'Confirmar aprobación' }).click();

  await expect(
    page.getByText('Ficha aprobada y snapshot guardado por el backend.'),
  ).toBeVisible();
  await expect(page.getByText(/Aprobada por admin@example.test/)).toBeVisible();
  await expect(page.getByText(/Historial de snapshots aprobados \(1\)/)).toBeVisible();
  await expect(page.getByText('Vigente', { exact: true })).toBeVisible();

  const approveRequest = captured.find((entry) => entry.ruta.endsWith('/approve'));
  expect(approveRequest?.body).toEqual({
    expectedFingerprint: fingerprint,
    expectedRevision: 3,
  });
});

test('muestra advertencia de aprobación desactualizada y permite aprobar nueva versión', async ({
  page,
}) => {
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            idCategoria: 22,
            name: 'Látex Estándar',
            slug: 'latex-estandar',
            path: 'Globos > Látex Estándar',
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      const draft = borrador();
      draft.fichaApproval = {
        status: 'outdated',
        currentSnapshotId: 'snap_old',
        approvedFingerprint: fingerprint,
        approvedAt: now,
        approvedBy: { idUsuario: 1, email: 'admin@example.test' },
      };
      draft.approvedSnapshots = [
        {
          id: 'snap_old',
          preparationId: 'imp_1',
          version: 1,
          fingerprint,
          createdAt: now,
          approvedBy: { idUsuario: 1, email: 'admin@example.test' },
          status: 'approved',
          ficha: propuesta(),
          canonicalData: {},
        },
      ];
      draft.fichaState = fichaState('outdated');
      await responder(route, { data: draft });
      return true;
    }
    return false;
  });

  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await expect(
    page.getByText(/La ficha cambió después de su última aprobación/),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Aprobar nueva versión' })).toBeVisible();
  await expect(page.getByText(/v1 ·/)).toBeVisible();
  await expect(page.getByText('Histórico', { exact: true })).toBeVisible();
});

test('recarga el draft ante 409 de aprobación y muestra el estado actualizado', async ({ page }) => {
  let draft = borrador();
  let draftGets = 0;
  let approveAttempts = 0;
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, {
        data: [
          { idCategoria: 22, name: 'Látex Estándar', slug: 'latex-estandar', path: 'Globos > Látex Estándar' },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/attributes') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      draftGets += 1;
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/approve') && metodo === 'POST') {
      approveAttempts += 1;
      if (approveAttempts === 1) {
        const changed = borrador();
        changed.revision = 4;
        changed.structuredProposal = {
          ...changed.structuredProposal!,
          product: {
            ...changed.structuredProposal!.product,
            name: 'Globo cambiado mientras tanto',
            status: 'edited',
          },
        };
        changed.fichaApproval = {
          status: 'outdated',
          currentSnapshotId: 'snap_old',
          approvedFingerprint: fingerprint,
          approvedAt: now,
          approvedBy: { idUsuario: 1, email: 'admin@example.test' },
        };
        changed.fichaState = fichaState('outdated');
        draft = changed;
        await responder(
          route,
          { statusCode: 409, message: 'El borrador cambió (revisión 4); recarga antes de aprobar.' },
          409,
        );
        return true;
      }
      await responder(route, { data: draft });
      return true;
    }
    return false;
  });
  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page.getByRole('button', { name: 'Aprobar ficha', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar aprobación' }).click();

  await expect(page.getByText(/El borrador cambió \(revisión 4\)/)).toBeVisible();
  await expect(page.getByText(/La ficha se recargó con el estado más reciente/)).toBeVisible();
  await expect(page.getByText(/Revisión 4/)).toBeVisible();
  await expect(
    page.getByText(/La ficha cambió después de su última aprobación/),
  ).toBeVisible();
  expect(draftGets).toBeGreaterThanOrEqual(2);
});

test('limpia el mensaje de éxito cuando la ficha cambia después de aprobar', async ({ page }) => {
  let draft = borrador();
  const captured: Array<{ ruta: string; body: unknown }> = [];
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    const body = route.request().postDataJSON?.() ?? null;
    if (metodo === 'PATCH' || metodo === 'POST') {
      captured.push({ ruta, body });
    }
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/approve') && metodo === 'POST') {
      draft = {
        ...draft,
        revision: 4,
        fichaApproval: {
          status: 'approved',
          currentSnapshotId: 'snap_1',
          approvedFingerprint: fingerprint,
          approvedAt: now,
          approvedBy: { idUsuario: 1, email: 'admin@example.test' },
        },
        approvedSnapshots: [
          {
            id: 'snap_1',
            preparationId: 'imp_1',
            version: 1,
            fingerprint,
            createdAt: now,
            approvedBy: { idUsuario: 1, email: 'admin@example.test' },
            status: 'approved',
            ficha: propuesta(),
            canonicalData: {},
          },
        ],
        fichaState: fichaState('approved'),
      };
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/product') && metodo === 'PATCH') {
      draft = {
        ...draft,
        revision: 5,
        structuredProposal: {
          ...draft.structuredProposal!,
          product: {
            ...draft.structuredProposal!.product,
            name: 'Globo editado tras aprobar',
            editedName: 'Globo editado tras aprobar',
            status: 'edited',
          },
        },
        fichaState: fichaState('outdated'),
      };
      await responder(route, { data: draft });
      return true;
    }
    return false;
  });
  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page.getByRole('button', { name: 'Aprobar ficha', exact: true }).click();
  await page.getByRole('button', { name: 'Confirmar aprobación' }).click();
  await expect(
    page.getByText('Ficha aprobada y snapshot guardado por el backend.'),
  ).toBeVisible();

  await page.getByLabel('Nombre del producto').fill('Globo editado tras aprobar');
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
  await expect(
    page.getByText('Ficha aprobada y snapshot guardado por el backend.'),
  ).toBeHidden();
  await expect(
    page.getByText(/La ficha cambió después de su última aprobación/),
  ).toBeVisible();
  expect(
    captured.some(
      (entry) =>
        entry.ruta.endsWith('/proposals/product') &&
        (entry.body as { name?: string }).name === 'Globo editado tras aprobar',
    ),
  ).toBe(true);
});

test('sincroniza el editor tras regeneración parcial y guarda el valor nuevo', async ({ page }) => {
  let draft = borrador();
  let generated = false;
  const captured: Array<{ ruta: string; body: unknown }> = [];
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    const body = route.request().postDataJSON?.() ?? null;
    if (metodo === 'PATCH' || metodo === 'POST') captured.push({ ruta, body });
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/generate') && metodo === 'POST') {
      generated = true;
      draft = {
        ...draft,
        revision: 4,
        structuredProposal: {
          ...propuesta(),
          generatedAt: now,
          product: {
            ...propuesta().product,
            name: 'Globo regenerado por sección',
            editedName: null,
            status: 'edited',
          },
        },
        fichaState: fichaState('outdated'),
      };
      await responder(route, { data: { runId: 'run_1' } }, 201);
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/product') && metodo === 'PATCH') {
      await responder(route, { data: { ...draft, revision: 5 } });
      return true;
    }
    return false;
  });
  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page.getByLabel('Nombre del producto').fill('Nombre local viejo');
  await page.getByLabel('Regenerar sección').selectOption('product');
  await page.getByRole('button', { name: 'Regenerar', exact: true }).click();
  await expect(page.getByLabel('Nombre del producto')).toHaveValue('Globo regenerado por sección');
  expect(generated).toBe(true);
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();
  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/proposals/product'))?.body,
    )
    .toMatchObject({ name: 'Globo regenerado por sección' });
});

test('permite seleccionar categoría y crear presentación manual en UI', async ({ page }) => {
  let draft = borrador();
  const captured: Array<{ ruta: string; body: unknown }> = [];
  draft.structuredProposal = {
    ...draft.structuredProposal!,
    product: {
      ...draft.structuredProposal!.product,
      status: 'proposed',
      category: {
        name: null,
        slug: null,
        idCategoria: null,
        exists: false,
        status: 'needs_confirmation',
        mergeStatus: 'new',
        reason: null,
        dependency: null,
        source: 'agent_inference',
        pendingSuggestion: null,
      },
    },
    presentations: [],
  };
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    const body = route.request().postDataJSON?.() ?? null;
    if (metodo === 'PATCH' || metodo === 'POST') captured.push({ ruta, body });
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            idCategoria: 22,
            name: 'Látex Estándar',
            slug: 'latex-estandar',
            path: 'Globos > Látex Estándar',
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/category') && metodo === 'PATCH') {
      draft = {
        ...draft,
        revision: draft.revision + 1,
        structuredProposal: {
          ...draft.structuredProposal!,
          product: {
            ...draft.structuredProposal!.product,
            category: {
              name: 'Látex Estándar',
              slug: 'latex-estandar',
              idCategoria: 22,
              exists: true,
              status: 'edited',
              mergeStatus: 'unchanged',
              reason: 'Categoría seleccionada manualmente por el usuario.',
              dependency: null,
              source: 'user_input',
              pendingSuggestion: null,
            },
          },
        },
      };
      await responder(route, { data: draft });
      return true;
    }
    if (
      ruta.endsWith('/admin/importador/drafts/imp_1/proposals/presentations') &&
      metodo === 'POST'
    ) {
      draft = {
        ...draft,
        revision: draft.revision + 1,
        structuredProposal: {
          ...draft.structuredProposal!,
          presentations: [
            ...draft.structuredProposal!.presentations,
            {
              id: 'pres_manual',
              name: 'Caja x 10',
              unitsReference: 10,
              minimum: 10,
              step: 10,
              reason: 'Presentación agregada manualmente por el usuario.',
              status: 'edited',
              mergeStatus: 'new',
              complete: true,
              missing: [],
              order: 1,
              principal: true,
              source: 'user_input',
              confidence: 'high',
              pendingSuggestion: null,
              createdAt: now,
              updatedAt: now,
            },
          ],
        },
      };
      await responder(route, { data: draft }, 201);
      return true;
    }
    return false;
  });
  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page
    .getByLabel('Categoría hoja activa')
    .selectOption({ label: 'Globos > Látex Estándar' });
  await page.getByRole('button', { name: 'Usar categoría seleccionada' }).click();
  await expect
    .poll(() => captured.find((entry) => entry.ruta.endsWith('/proposals/category'))?.body)
    .toEqual({ idCategoria: 22 });

  await page.getByRole('button', { name: 'Agregar presentación' }).click();
  await expect(page.getByRole('heading', { name: 'Agregar presentación manual' })).toBeVisible();
  await page.getByLabel('Nombre de la presentación').fill('Caja x 10');
  await page.getByLabel('Unidades de referencia').fill('10');
  await page.getByLabel('Mínimo', { exact: true }).fill('10');
  await page.getByLabel('Salto', { exact: true }).fill('10');
  await page.getByRole('button', { name: 'Crear presentación' }).click();
  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/proposals/presentations'))?.body,
    )
    .toMatchObject({
      name: 'Caja x 10',
      unitsReference: 10,
      minimum: 10,
      step: 10,
      order: 1,
      principal: false,
    });
});

test('permite agregar un atributo Material manual del catálogo y completar la dependencia', async ({
  page,
}) => {
  let draft = borrador();
  draft.structuredProposal = {
    ...draft.structuredProposal!,
    product: {
      ...draft.structuredProposal!.product,
      status: 'accepted',
      category: {
        name: 'Látex Estándar',
        slug: 'latex-estandar',
        idCategoria: 22,
        exists: true,
        status: 'needs_confirmation',
        mergeStatus: 'unchanged',
        reason: 'Categoría sugerida.',
        dependency: {
          attributeName: 'Material',
          expectedValue: 'Látex',
          satisfied: false,
          reason:
            'La categoría "Látex Estándar" presupone Material = Látex; confirma ese atributo antes de aceptar la categoría.',
        },
        source: 'catalog',
        pendingSuggestion: null,
      },
    },
    attributes: [],
  };
  const captured: Array<{ ruta: string; body: unknown }> = [];
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (manejarSesion(route, ruta, metodo, admin)) return true;
    const body = route.request().postDataJSON?.() ?? null;
    if (metodo === 'PATCH' || metodo === 'POST') captured.push({ ruta, body });
    if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
      await responder(route, { data: openCodeStatus });
      return true;
    }
    if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            idCategoria: 22,
            name: 'Látex Estándar',
            slug: 'latex-estandar',
            path: 'Globos > Látex Estándar',
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/attributes') && metodo === 'GET') {
      await responder(route, {
        data: [
          {
            idAtributo: 9,
            name: 'Material',
            type: 'TEXTO',
            unit: null,
            values: [
              { idValor: 91, value: 'Látex' },
              { idValor: 92, value: 'Plástico' },
            ],
          },
        ],
      });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/attributes') && metodo === 'POST') {
      draft = {
        ...draft,
        revision: draft.revision + 1,
        structuredProposal: {
          ...draft.structuredProposal!,
          product: {
            ...draft.structuredProposal!.product,
            category: {
              ...draft.structuredProposal!.product.category,
              dependency: {
                attributeName: 'Material',
                expectedValue: 'Látex',
                satisfied: true,
                reason:
                  'La categoría "Látex Estándar" presupone Material = Látex; el dato está confirmado.',
              },
            },
          },
          attributes: [
            {
              id: 'attr_manual',
              name: 'Material',
              value: 'Látex',
              type: 'TEXTO',
              status: 'edited',
              confidence: 'high',
              source: 'user_input',
              reason: 'Confirmado manualmente.',
              existing: true,
              attributeExists: true,
              valueExists: true,
              attributeActive: true,
              valueActive: true,
              catalogAttributeId: 9,
              catalogValueId: 91,
              catalogAttributeName: 'Material',
              typeMismatch: false,
              editedName: null,
              editedValue: null,
              pendingSuggestion: null,
              mergeStatus: 'new',
              createdAt: now,
              updatedAt: now,
            },
          ],
        },
        decisionHistory: [
          {
            id: 'hist_attr',
            at: now,
            action: 'attribute_created',
            section: 'attributes',
            entityId: 'attr_manual',
            status: 'edited',
            detail: 'Atributo manual: Material = Látex',
          },
        ],
      };
      await responder(route, { data: draft }, 201);
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_1/proposals/product') && metodo === 'PATCH') {
      draft = {
        ...draft,
        revision: draft.revision + 1,
        structuredProposal: {
          ...draft.structuredProposal!,
          product: {
            ...draft.structuredProposal!.product,
            category: {
              ...draft.structuredProposal!.product.category,
              status: 'accepted',
            },
          },
        },
      };
      await responder(route, { data: draft });
      return true;
    }
    return false;
  });
  await page.goto('/admin/importador/imp_1');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page.getByRole('button', { name: 'Agregar atributo' }).first().click();
  await expect(
    page.getByRole('heading', { name: 'Agregar atributo manual' }),
  ).toBeVisible();
  await page.getByLabel('Atributo del catálogo').selectOption({ label: 'Material' });
  await page.getByLabel('Valor del catálogo').selectOption({ label: 'Látex' });
  await page.getByLabel('Justificación (opcional)').fill('Confirmado manualmente');
  await page.getByRole('button', { name: 'Agregar atributo' }).last().click();
  await expect
    .poll(() => captured.find((entry) => entry.ruta.endsWith('/proposals/attributes'))?.body)
    .toEqual({ idAtributo: 9, idValor: 91, reason: 'Confirmado manualmente' });
  await expect(page.getByText('Material', { exact: true })).toBeVisible();
  await expect(page.getByText(/Origen: Usuario|Usuario · confianza Alta/)).toBeVisible();

  await page.getByRole('button', { name: 'Aceptar', exact: true }).click();
  await expect
    .poll(() => captured.find((entry) => entry.ruta.endsWith('/proposals/product'))?.body)
    .toEqual({ categoryStatus: 'accepted' });
});
