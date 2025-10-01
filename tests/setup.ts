process.env.VITEST = 'true';

import { afterEach, vi } from 'vitest';

afterEach(() => {
  vi.restoreAllMocks();
});
