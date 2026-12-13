import { AppController } from './app.controller.js';
import { PrismaService } from './prisma/prisma.service.js';

// Unit test: the database is replaced by a fake (mock), so this test
// checks the controller's own logic only.
describe('AppController', () => {
  it('returns ok when the database answers', async () => {
    const prisma = { $queryRaw: vi.fn().mockResolvedValue([1]) };
    const controller = new AppController(prisma as unknown as PrismaService);

    await expect(controller.health()).resolves.toEqual({
      status: 'ok',
      service: 'PharmaLink API',
    });
    expect(prisma.$queryRaw).toHaveBeenCalledOnce();
  });

  it('fails when the database is down', async () => {
    const prisma = { $queryRaw: vi.fn().mockRejectedValue(new Error('down')) };
    const controller = new AppController(prisma as unknown as PrismaService);

    await expect(controller.health()).rejects.toThrow('down');
  });
});
