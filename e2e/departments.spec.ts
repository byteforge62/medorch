import { expect, test } from '@playwright/test';

import { authFile, resetFixtures } from './helpers';

test.describe('departments directory', () => {
  test.use({
    storageState: authFile('admin'),
    viewport: { width: 1440, height: 1000 },
  });

  test.beforeAll(() => {
    resetFixtures();
  });

  test('shows large themed cards with selection, search and detail panel', async ({
    page,
  }) => {
    const extraDepartments = [
      { name: 'QA Cardiology', description: 'Heart and cardiac care.' },
      { name: 'QA Orthopedics', description: 'Bone and joint care.' },
      { name: 'QA Neurosurgery', description: 'Brain and spine care.' },
      { name: 'QA Clinical Services', description: 'General clinical division.' },
    ];

    for (const department of extraDepartments) {
      const response = await page.request.post('/api/departments', {
        data: department,
      });
      expect(response.status(), await response.text()).toBe(200);
    }

    await page.goto('/departments');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Clinical divisions' }),
    ).toBeVisible();

    const directory = page.locator(
      'section[aria-label="Department directory"]',
    );
    const cards = directory.locator('ul li button');
    const detail = page.locator('article[aria-labelledby="division-title"]');
    const search = page.getByLabel('Search departments');

    await expect(cards).toHaveCount(5);

    const themedCards = [
      ['QA Cardiology', '/departments/cardiology.svg', 'Cardiac care'],
      [
        'QA Clinical Services',
        '/departments/clinical-division.svg',
        'Clinical division',
      ],
      [
        'QA General Surgery',
        '/departments/general-surgery.svg',
        'Surgical care',
      ],
      ['QA Neurosurgery', '/departments/neurosurgery.svg', 'Neurosurgical care'],
      ['QA Orthopedics', '/departments/orthopedics.svg', 'Orthopedic care'],
    ] as const;

    for (const [name, themePath, label] of themedCards) {
      const card = directory.getByRole('button', { name: new RegExp(name) });
      await expect(card).toBeVisible();
      await expect(card).toContainText(label);

      const box = await card.boundingBox();
      expect(box).not.toBeNull();
      expect(box!.height).toBeGreaterThanOrEqual(180);
      expect(box!.width).toBeGreaterThanOrEqual(300);

      const layers = await card.evaluate((element) =>
        Array.from(
          element.querySelectorAll(':scope > span[aria-hidden="true"]'),
        ).map((layer) => {
          const style = getComputedStyle(layer);
          return {
            backgroundImage: style.backgroundImage,
            backgroundSize: style.backgroundSize,
          };
        }),
      );

      expect(layers.length).toBeGreaterThanOrEqual(2);
      expect(layers[0]?.backgroundImage).toContain(themePath);
      expect(layers[0]?.backgroundSize).toBe('cover');
      expect(layers[1]?.backgroundImage).toContain('linear-gradient');
    }

    // The first active department is selected and shown in the detail panel.
    const cardiologyCard = directory.getByRole('button', {
      name: /QA Cardiology/,
    });
    await expect(cardiologyCard).toHaveAttribute('aria-pressed', 'true');
    await expect(
      detail.getByRole('heading', { level: 2 }),
    ).toHaveText('QA Cardiology');
    await expect(detail).toContainText('Cardiac care');
    await expect(detail).toContainText('Heart and cardiac care.');
    await expect(detail).toContainText('No head assigned.');
    await expect(detail).toContainText('Operational footprint');

    const detailBackground = await detail
      .locator('span.bg-cover')
      .first()
      .evaluate((layer) => getComputedStyle(layer).backgroundImage);
    expect(detailBackground).toContain('/departments/cardiology.svg');

    // Selecting another card updates the pressed state and the detail panel.
    const orthopedicsCard = directory.getByRole('button', {
      name: /QA Orthopedics/,
    });
    await orthopedicsCard.click();
    await expect(orthopedicsCard).toHaveAttribute('aria-pressed', 'true');
    await expect(cardiologyCard).toHaveAttribute('aria-pressed', 'false');
    await expect(
      detail.getByRole('heading', { level: 2 }),
    ).toHaveText('QA Orthopedics');
    await expect(detail).toContainText('Orthopedic care');
    await expect(detail).toContainText('Bone and joint care.');

    // Search narrows the cards and the detail panel falls back to the first match.
    await search.fill('Ortho');
    await expect(cards).toHaveCount(1);
    await expect(orthopedicsCard).toBeVisible();
    await expect(cardiologyCard).toHaveCount(0);
    await expect(
      detail.getByRole('heading', { level: 2 }),
    ).toHaveText('QA Orthopedics');

    await search.fill('no such division');
    await expect(cards).toHaveCount(0);
    await expect(page.getByText('No departments match')).toBeVisible();
    await expect(page.getByText('No division selected')).toBeVisible();
    await expect(detail).toHaveCount(0);

    await search.fill('');
    await expect(cards).toHaveCount(5);

    // The fixture department shows its full detail panel.
    const surgeryCard = directory.getByRole('button', {
      name: /QA General Surgery/,
    });
    await surgeryCard.click();
    await expect(surgeryCard).toHaveAttribute('aria-pressed', 'true');
    await expect(
      detail.getByRole('heading', { level: 2 }),
    ).toHaveText('QA General Surgery');
    await expect(detail).toContainText(
      'Department created for automated QA fixtures.',
    );
    await expect(detail).toContainText(/Clinicians\s*1\s*profiles/);
    await expect(detail).toContainText(/Theatres\s*2\s*rooms/);
    await expect(detail).toContainText(/Equipment\s*3\s*assets/);
    await expect(detail).toContainText(/Case records\s*6\s*all time/);
  });
});
