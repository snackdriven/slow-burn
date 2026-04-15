import { test, expect } from '@playwright/test';

test('MVP: seed renders, claude turn kicks off, fold + drift meter + timeline visible', async ({ page }) => {
  // Mock the Anthropic API at the network layer. Handle preflight + POST.
  await page.route('**/v1/messages**', async (route) => {
    const req = route.request();
    if (req.method() === 'OPTIONS') {
      await route.fulfill({
        status: 204,
        headers: {
          'access-control-allow-origin': '*',
          'access-control-allow-methods': 'POST, OPTIONS',
          'access-control-allow-headers': '*',
        },
      });
      return;
    }
    const body = [
      'event: message_start\ndata: {"type":"message_start","message":{"id":"msg_1","type":"message","role":"assistant","model":"claude-sonnet-4-6","content":[],"stop_reason":null,"stop_sequence":null,"usage":{"input_tokens":1,"output_tokens":1}}}\n\n',
      'event: content_block_start\ndata: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}\n\n',
      'event: content_block_delta\ndata: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"The fire was fine."}}\n\n',
      'event: content_block_stop\ndata: {"type":"content_block_stop","index":0}\n\n',
      'event: message_delta\ndata: {"type":"message_delta","delta":{"stop_reason":"end_turn","stop_sequence":null},"usage":{"output_tokens":5}}\n\n',
      'event: message_stop\ndata: {"type":"message_stop"}\n\n',
    ].join('');
    await route.fulfill({
      status: 200,
      headers: {
        'content-type': 'text/event-stream',
        'access-control-allow-origin': '*',
      },
      body,
    });
  });

  await page.goto('/');
  await expect(page).toHaveTitle('Exquisite Corpse Machine');

  // Fill seed screen
  await page.getByLabel(/^seed$/i).fill('The last QA report said everything was fine.');
  await page.getByLabel(/anthropic api key/i).fill('sk-test-key');
  await page.getByRole('button', { name: /start the tape/i }).click();

  // Seed segment renders
  await expect(page.getByText(/SEED/)).toBeVisible();
  await expect(page.getByText(/everything was fine/)).toBeVisible();

  // Claude turn card appears (whether stream delivered text or not — structural check)
  await expect(page.getByText(/TURN 1 \/\/ CLAUDE/i)).toBeVisible({ timeout: 5000 });

  // Fold indicator visible
  await expect(page.getByText(/FOLD.*lines visible/)).toBeVisible();

  // Drift meter renders
  await expect(page.getByText(/DRIFT \d+%/)).toBeVisible();

  // Mutation timeline renders once there's more than one segment
  await expect(page.getByText(/MUTATION TIMELINE/i)).toBeVisible();

  // Toolbar buttons wired up
  await expect(page.getByRole('button', { name: /share link/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /mutation report/i })).toBeVisible();
});
