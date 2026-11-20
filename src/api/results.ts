import { joinInstances, type InstanceSetFile } from '@/data/load';
import type { Api } from './client';
import { runFileName, type Environment } from './types';

export interface ServerRunFile {
  env: Environment;
  fileName: string;
  /** Self-contained v4 run file (instances joined), ready for `loadText` or a download. */
  text: string;
}

/** Fetch the result file of each environment and join the shared instance set into it (plan §4, W-82, W-03). */
export async function fetchRunFiles(api: Api, runId: string, envs: Environment[]): Promise<ServerRunFile[]> {
  const sets = new Map<string, Promise<InstanceSetFile>>();
  return Promise.all(
    envs.map(async (env) => {
      const run = (await api.file(runId, runFileName(env))) as Record<string, unknown>;
      const name = (run.instance_set as { file?: string } | undefined)?.file;
      let joined = run;
      if (name) {
        if (!sets.has(name)) sets.set(name, api.file(runId, name) as Promise<InstanceSetFile>);
        joined = joinInstances(run, await sets.get(name)!);
      }
      return { env, fileName: `run-${runId}-${env}.json`, text: JSON.stringify(joined) };
    }),
  );
}
