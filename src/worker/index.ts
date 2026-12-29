import { app } from "./app";
import { createDb } from "./core/db";
import type { Bindings } from "./core/env";
import { photoStorageFor } from "./core/photo-storage";
import { drainFileDeletes } from "./modules/admin/file-cleanup";
import { runFinancesSweep } from "./modules/finances/finances.cron";
import { runFitnessSweep } from "./modules/fitness/fitness.cron";
import { runDailySweep } from "./modules/garage/cron";

export default {
  fetch: app.fetch,
  scheduled: (_controller, env, ctx) => {
    ctx.waitUntil(
      Promise.all([
        drainFileDeletes(createDb(env.DB), photoStorageFor(env)),
        runDailySweep(env),
        runFinancesSweep(env),
        runFitnessSweep(env),
      ])
    );
  },
} satisfies ExportedHandler<Bindings>;
