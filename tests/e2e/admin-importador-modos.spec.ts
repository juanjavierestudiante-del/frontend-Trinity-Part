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

const openCodeStatus = {
  enabled: true,
  managed: true,
  connected: true,
  starting: false,
  version: '1',
  agent: 'catalog-manager',
  model: 'provider/model',
  modelAvailable: true,
  vision: true,
  workspaceName: 'catalog-agent',
  lastError: null,
};

const productoOpcion = {
  idProducto: 42,
  nombre: 'Cortina Metálica 2m x 1m',
  slug: 'cortina-metalica-2m-x-1m',
  categoria: {
    idCategoria: 22,
    nombre: 'Cortinas Metálicas',
    slug: 'cortinas-metalicas',
  },
  atributoPrincipal: 'Color',
};

const snapshotProducto = {
  idProducto: 42,
  nombre: 'Cortina Metálica 2m x 1m',
  slug: 'cortina-metalica-2m-x-1m',
  estado: 'Activo',
  descripcionCorta: 'Cortina brillante',
  descripcion: 'Cortina metálica para decoración.',
  destacado: true,
  rating: '4.5',
  metaTitulo: 'Cortina metálica',
  metaDescripcion: 'Compra cortina metálica',
  categoria: {
    idCategoria: 22,
    nombre: 'Cortinas Metálicas',
    slug: 'cortinas-metalicas',
    estado: 'Activo',
  },
  atributoPrincipal: {
    idAtributo: 1,
    nombre: 'Color',
    tipo: 'TEXTO',
    unidad: null,
    tipoVisualizacion: 'color',
    estado: 'Activo',
  },
  atributos: [
    {
      idAtributo: 3,
      nombre: 'Material',
      tipo: 'TEXTO',
      unidad: null,
      tipoVisualizacion: 'text',
      valor: 'Aluminio/Foil',
      valorTexto: 'Aluminio/Foil',
      valorNumero: null,
      valorBooleano: null,
      orden: 1,
      estado: 'Activo',
    },
  ],
  variantes: [
    {
      idVariante: 9,
      idValor: 11,
      valor: 'Rojo',
      idMarca: 2,
      marca: 'Party',
      sku: 'GLO-0042-0001',
      codigoBarras: '123456789',
      peso: '0.10',
      estado: 'Activo',
      inventario: { stockActual: 5, stockMinimo: 1, stockMaximo: 10 },
      imagenes: [],
    },
  ],
  presentaciones: [
    {
      idPresentacion: 7,
      nombre: 'Unidad',
      unidadesReferencia: 1,
      minimo: 1,
      salto: 1,
      principal: true,
      orden: 1,
      estado: 'Activo',
      precios: [
        {
          idPrecio: 99,
          idListaPrecio: 55,
          precioUnitario: '12.5000',
          estado: 'Activo',
        },
      ],
    },
  ],
  listasPrecio: [
    {
      idListaPrecio: 55,
      nombre: 'Principal',
      orden: 0,
      estado: 'Activo',
      principal: true,
    },
  ],
  imagenes: [
    {
      idImagen: 1,
      url: 'https://res.cloudinary.com/demo/producto.jpg',
      principal: true,
      ordenImagen: 1,
      estado: 'Activo',
    },
  ],
  capturadoEn: now,
};

function propuestaBase() {
  return {
    schemaVersion: '1.0',
    generatedAt: now,
    sourceMessageId: null,
    product: {
      name: 'Cortina Metálica 2m x 1m (copia)',
      shortDescription: 'Cortina brillante',
      editedName: null,
      editedShortDescription: null,
      brand: null,
      editedBrand: null,
      description: 'Cortina metálica para decoración.',
      editedDescription: null,
      source: 'catalog',
      confidence: 'high',
      category: {
        name: 'Cortinas Metálicas',
        slug: 'cortinas-metalicas',
        idCategoria: 22,
        exists: true,
        status: 'accepted',
        mergeStatus: 'unchanged',
        reason: 'Categoría original.',
        dependency: null,
        source: 'catalog',
        pendingSuggestion: null,
      },
      reason: 'Copia editable del producto original #42.',
      status: 'accepted',
      mergeStatus: 'unchanged',
      pendingSuggestion: null,
    },
    variantAxis: {
      attributeName: 'Color',
      attributeExists: true,
      catalogAttributeId: 1,
      noVariantsConfirmed: false,
      source: 'catalog',
      confidence: 'high',
      reason: 'Eje original.',
      status: 'accepted',
      mergeStatus: 'unchanged',
      pendingSuggestion: null,
    },
    attributes: [
      {
        id: 'attr_1',
        name: 'Material',
        value: 'Aluminio/Foil',
        type: 'TEXTO',
        status: 'accepted',
        confidence: 'high',
        source: 'catalog',
        reason: 'Dato original.',
        existing: true,
        attributeExists: true,
        valueExists: true,
        attributeActive: true,
        valueActive: true,
        catalogAttributeId: 3,
        catalogValueId: 31,
        catalogAttributeName: 'Material',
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
        reason: 'Variante original.',
        status: 'accepted',
        mergeStatus: 'unchanged',
        complete: true,
        missing: [],
        editedName: null,
        editedDifferentiators: null,
        pendingSuggestion: null,
        order: 1,
        source: 'catalog',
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
        reason: 'Presentación original.',
        status: 'accepted',
        mergeStatus: 'unchanged',
        complete: true,
        missing: [],
        order: 1,
        principal: true,
        source: 'catalog',
        confidence: 'high',
        pendingSuggestion: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    unknowns: [],
    validation: { valid: true, errors: [], warnings: [], checkedAt: now },
  };
}

function borrador(overrides: Record<string, unknown> = {}) {
  return {
    id: 'imp_copy',
    name: 'Cortina Metálica 2m x 1m (copia)',
    initialMessage: 'Cambia solo la descripción.',
    workMode: 'existing-copy',
    referenceProduct: null,
    originalProduct: snapshotProducto,
    status: 'idle',
    createdAt: now,
    updatedAt: now,
    revision: 0,
    sessionId: 'ses_1',
    sessionAgent: 'catalog-manager',
    sessionModel: 'provider/model',
    sessionRebuilt: false,
    messages: [],
    attachments: [],
    proposals: [],
    structuredProposal: propuestaBase(),
    proposalMeta: {
      schemaVersion: '1.0',
      lastGeneratedAt: now,
      lastSourceMessageId: null,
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
    activeRunId: null,
    lastError: null,
    ...overrides,
  };
}

async function mockComun(
  route: Parameters<Parameters<typeof interceptarApi>[1]>[0],
  ruta: string,
  metodo: string,
) {
  if (manejarSesion(route, ruta, metodo, admin)) return true;
  if (ruta.endsWith('/admin/importador/status') && metodo === 'GET') {
    await responder(route, { data: openCodeStatus });
    return true;
  }
  if (ruta.endsWith('/admin/importador/products') && metodo === 'GET') {
    await responder(route, { data: [productoOpcion] });
    return true;
  }
  if (ruta.endsWith('/admin/importador/categories') && metodo === 'GET') {
    await responder(route, { data: [] });
    return true;
  }
  if (ruta.endsWith('/admin/importador/attributes') && metodo === 'GET') {
    await responder(route, { data: [] });
    return true;
  }
  return false;
}

async function abrirNuevoModal(page: Page) {
  await page.goto('/admin/importador');
  await page.getByRole('button', { name: 'Nuevo borrador', exact: true }).first().click();
  await expect(page.getByRole('heading', { name: 'Nuevo borrador de producto' })).toBeVisible();
}

test('crea borrador reference buscando y seleccionando un producto activo', async ({ page }) => {
  const captured: Array<{ ruta: string; metodo: string; body: unknown }> = [];
  let creado = false;
  const draftReference = borrador({
    id: 'imp_ref',
    name: 'Cortina nueva',
    initialMessage: 'Crea similar con otros colores.',
    workMode: 'reference',
    referenceProduct: snapshotProducto,
    originalProduct: null,
    structuredProposal: null,
  });
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (await mockComun(route, ruta, metodo)) return true;
    if (metodo !== 'GET') {
      captured.push({ ruta, metodo, body: route.request().postDataJSON?.() ?? null });
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'POST') {
      creado = true;
      await responder(route, { data: draftReference }, 201);
      return true;
    }
    if (creado && ruta.endsWith('/admin/importador/drafts/imp_ref') && metodo === 'GET') {
      await responder(route, { data: draftReference });
      return true;
    }
    return false;
  });

  await abrirNuevoModal(page);
  await page
    .getByRole('radio', { name: /Nuevo producto con referencia/ })
    .check();
  await page.getByLabel('Buscar producto activo de referencia').fill('cortina');
  await expect(
    page.getByRole('button', { name: /#42 · Cortina Metálica 2m x 1m/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: /#42 · Cortina Metálica 2m x 1m/ }).click();
  await expect(
    page.getByText(/Producto de referencia seleccionado: #42/),
  ).toBeVisible();
  await page.getByLabel('Nombre provisional').fill('Cortina nueva');
  await page.getByLabel('Mensaje inicial').fill('Crea similar con otros colores.');
  await page.getByRole('button', { name: 'Crear borrador' }).click();

  await expect(page).toHaveURL(/\/admin\/importador\/imp_ref$/);
  expect(
    captured.find((entry) => entry.ruta.endsWith('/admin/importador/drafts'))?.body,
  ).toEqual({
    name: 'Cortina nueva',
    initialMessage: 'Crea similar con otros colores.',
    mode: 'reference',
    productId: 42,
  });
  await expect(page.getByText('Modo: Nuevo producto con referencia')).toBeVisible();
  await expect(
    page.getByText(/Producto de referencia:/).getByText('#42 · Cortina Metálica 2m x 1m'),
  ).toBeVisible();
});

test('crea copia editable desde producto existente y muestra el producto original', async ({
  page,
}) => {
  const captured: Array<{ ruta: string; metodo: string; body: unknown }> = [];
  let creado = false;
  const draftCopia = borrador({ id: 'imp_copia_nueva' });
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (await mockComun(route, ruta, metodo)) return true;
    if (metodo !== 'GET') {
      captured.push({ ruta, metodo, body: route.request().postDataJSON?.() ?? null });
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'POST') {
      creado = true;
      await responder(route, { data: draftCopia }, 201);
      return true;
    }
    if (
      creado &&
      ruta.endsWith('/admin/importador/drafts/imp_copia_nueva') &&
      metodo === 'GET'
    ) {
      await responder(route, { data: draftCopia });
      return true;
    }
    return false;
  });

  await abrirNuevoModal(page);
  await page
    .getByRole('radio', { name: /Copia editable de producto existente/ })
    .check();
  await page.getByLabel('Buscar producto activo original').fill('cortina');
  await page.getByRole('button', { name: /#42 · Cortina Metálica 2m x 1m/ }).click();
  await expect(page.getByLabel('Nombre provisional')).toHaveValue(
    'Cortina Metálica 2m x 1m (copia)',
  );
  await page.getByLabel('Mensaje inicial').fill('Conserva variantes y cambia la descripción.');
  await page.getByRole('button', { name: 'Crear borrador' }).click();

  await expect(page).toHaveURL(/\/admin\/importador\/imp_copia_nueva$/);
  expect(
    captured.find((entry) => entry.ruta.endsWith('/admin/importador/drafts'))?.body,
  ).toEqual({
    name: 'Cortina Metálica 2m x 1m (copia)',
    initialMessage: 'Conserva variantes y cambia la descripción.',
    mode: 'existing-copy',
    productId: 42,
  });
  await expect(page.getByText('Modo: Copia editable de producto existente')).toBeVisible();
  await expect(
    page.getByText(/Producto original:/).getByText('#42 · Cortina Metálica 2m x 1m'),
  ).toBeVisible();
  await expect(
    page.getByText(/Copia local editable; el producto original no se modifica/),
  ).toBeVisible();
});

test('muestra la pestaña Estado actual con el snapshot completo y sin errores de consola', async ({
  page,
}) => {
  const draft = borrador({ revision: 2 });
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => consoleErrors.push(`pageerror: ${error.message}`));
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(`console: ${message.text()}`);
  });

  await interceptarApi(page, async (route, ruta, metodo) => {
    if (await mockComun(route, ruta, metodo)) return true;
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_copy') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    return false;
  });

  await page.goto('/admin/importador/imp_copy');
  await page.getByRole('button', { name: 'Ver estado actual del producto' }).click();

  await expect(
    page.getByRole('heading', { name: 'Estado actual del producto original' }),
  ).toBeVisible();
  await expect(page.getByText('Cortina metálica para decoración.').first()).toBeVisible();
  await expect(page.getByText('Material', { exact: true })).toBeVisible();
  await expect(page.getByText('Aluminio/Foil').first()).toBeVisible();
  await expect(page.getByText('Rojo', { exact: true })).toBeVisible();
  await expect(page.getByText('SKU: GLO-0042-0001')).toBeVisible();
  await expect(page.getByText(/Stock: 5/)).toBeVisible();
  await expect(page.getByText('Unidad', { exact: true })).toBeVisible();
  await expect(
    page.getByText(/Lista Principal: 12\.5000 por unidad física/),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Datos preservados fuera del contrato' }),
  ).toBeVisible();

  await page.getByRole('button', { name: /Propuesta/ }).click();
  await expect(page.getByRole('heading', { name: '1. Información general' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '2. Atributos' })).toBeVisible();
  await expect(page.getByRole('heading', { name: '3. Variantes' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Presentaciones' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Datos desconocidos' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});

test('edita desde el editor visual, persiste en backend y continúa en el chat', async ({
  page,
}) => {
  let draft = borrador({ revision: 2 });
  const captured: Array<{ ruta: string; metodo: string; body: unknown }> = [];
  const routes: string[] = [];
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (await mockComun(route, ruta, metodo)) return true;
    routes.push(`${metodo} ${ruta}`);
    if (metodo !== 'GET') {
      captured.push({ ruta, metodo, body: route.request().postDataJSON?.() ?? null });
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_copy') && metodo === 'GET') {
      await responder(route, { data: draft });
      return true;
    }
    if (
      ruta.endsWith('/admin/importador/drafts/imp_copy/proposals/product') &&
      metodo === 'PATCH'
    ) {
      const body = route.request().postDataJSON?.() as { name?: string };
      draft = {
        ...draft,
        revision: draft.revision + 1,
        structuredProposal: {
          ...draft.structuredProposal,
          product: {
            ...draft.structuredProposal.product,
            editedName: body.name ?? null,
            status: 'edited',
            source: 'user_input',
          },
        },
      };
      await responder(route, { data: draft });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_copy/messages') && metodo === 'POST') {
      await responder(route, { data: { runId: 'run_1' } }, 202);
      return true;
    }
    return false;
  });

  await page.goto('/admin/importador/imp_copy');
  await expect(page.getByText('Modo: Copia editable de producto existente')).toBeVisible();
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await page.getByLabel('Nombre del producto').fill('Cortina editada visualmente');
  await page.getByRole('button', { name: 'Guardar cambios', exact: true }).click();

  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/proposals/product'))?.body,
    )
    .toEqual({
      name: 'Cortina editada visualmente',
      shortDescription: 'Cortina brillante',
      brand: null,
      description: 'Cortina metálica para decoración.',
    });
  await expect(page.getByLabel('Nombre del producto')).toHaveValue(
    'Cortina editada visualmente',
  );

  await page.getByRole('button', { name: 'Conversación' }).click();
  const mensaje = 'Cambia la descripción manteniendo las variantes.';
  await page.getByPlaceholder(/Escribe la información del producto/).fill(mensaje);
  await page.getByRole('button', { name: 'Enviar mensaje', exact: true }).click();
  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/drafts/imp_copy/messages'))?.body,
    )
    .toEqual({ text: mensaje, attachmentIds: [] });

  const actualizado = captured.find((entry) => entry.ruta.endsWith('/proposals/product'));
  expect(actualizado?.body).toMatchObject({ name: 'Cortina editada visualmente' });
  expect(routes.some((route) => route.includes('/admin/productos'))).toBe(false);
  expect(routes.some((route) => route.includes('/neon') || route.includes('cloudinary'))).toBe(
    false,
  );

  await page.reload();
  await page.getByRole('button', { name: /Propuesta/ }).click();
  await expect(page.getByLabel('Nombre del producto')).toHaveValue(
    'Cortina editada visualmente',
  );
});

test('publica producto solo con ficha aprobada, convierte precio de paquete y llama al backend', async ({
  page,
}) => {
  const fingerprint = `sha256:${'a'.repeat(64)}`;
  const base = borrador({ revision: 2 });
  const proposal = {
    ...base.structuredProposal,
    presentations: [
      {
        ...base.structuredProposal.presentations[0],
        name: 'Pack x100',
        unitsReference: 100,
        minimum: 100,
        step: 100,
      },
    ],
  };
  const approvedDraft = {
    ...base,
    structuredProposal: proposal,
    fichaApproval: {
      status: 'approved',
      currentSnapshotId: 'snap_1',
      approvedFingerprint: fingerprint,
      approvedAt: now,
      approvedBy: { idUsuario: 1, email: 'admin@example.test' },
    },
    fichaState: {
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
        status: 'approved',
        currentFingerprint: fingerprint,
        snapshotId: 'snap_1',
        approvedFingerprint: fingerprint,
        approvedAt: now,
        approvedBy: { idUsuario: 1, email: 'admin@example.test' },
        canApprove: false,
        blockingReasons: [],
      },
      preparation: { status: 'approved', hasProposal: true, isEditable: true },
    },
  };
  const captured: Array<{ ruta: string; metodo: string; body: unknown }> = [];
  let current = approvedDraft;
  await interceptarApi(page, async (route, ruta, metodo) => {
    if (await mockComun(route, ruta, metodo)) return true;
    if (metodo !== 'GET') {
      captured.push({ ruta, metodo, body: route.request().postDataJSON?.() ?? null });
    }
    if (ruta.endsWith('/admin/importador/drafts') && metodo === 'GET') {
      await responder(route, { data: [] });
      return true;
    }
    if (ruta.endsWith('/admin/importador/drafts/imp_copy') && metodo === 'GET') {
      await responder(route, { data: current });
      return true;
    }
    if (
      ruta.endsWith('/admin/importador/drafts/imp_copy/publish') &&
      metodo === 'POST'
    ) {
      current = {
        ...current,
        revision: 3,
        publishedProductId: 77,
        publishedAt: now,
        publishedBy: 'admin@example.test',
      };
      await responder(route, {
        data: {
          draft: current,
          producto: {
            idProducto: 77,
            nombre: 'Cortina Metálica 2m x 1m (copia)',
            slug: 'cortina-metalica-2m-x-1m-copia',
            estado: 'Activo',
          },
          alreadyPublished: false,
        },
      });
      return true;
    }
    return false;
  });

  await page.goto('/admin/importador/imp_copy');
  await page.getByRole('button', { name: /Propuesta/ }).click();
  const publishButton = page.getByRole('button', { name: 'Publicar producto' });
  await expect(publishButton).toBeEnabled();
  await publishButton.click();

  await expect(
    page.getByRole('heading', { name: 'Publicar producto en el catálogo' }),
  ).toBeVisible();
  await expect(
    page.getByText(/Se creará el producto en el catálogo real/),
  ).toBeVisible();
  await page.getByLabel('Precio por paquete de 100 unidades (Bs)').fill('50.00');
  await expect(page.getByText(/Se guardará Bs\. 0\.5000 por unidad física/)).toBeVisible();

  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: 'Publicar producto' }).click();
  await expect
    .poll(() =>
      captured.find((entry) => entry.ruta.endsWith('/drafts/imp_copy/publish'))?.body,
    )
    .toEqual({
      confirmar: true,
      expectedFingerprint: fingerprint,
      expectedRevision: 2,
      preciosPresentacion: [{ presentacionId: 'pres_1', precioUnitario: '0.5000' }],
    });
  await expect(
    page.getByText('Producto publicado en el catálogo como #77.'),
  ).toBeVisible();
  await expect(page.getByRole('link', { name: 'Abrir producto' })).toHaveAttribute(
    'href',
    '/admin/productos/77',
  );
});
