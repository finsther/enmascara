import { fileURLToPath } from 'node:url';
import {
  REFERENCE_PACKAGES,
  referencePluginOptions,
} from '../src/docs/reference.ts';
import { referenceProblems } from '../src/docs/reference-validation.ts';

function fromSite(path: string): string {
  return fileURLToPath(new URL(`../${path}`, import.meta.url));
}

const problems = await Promise.all(
  REFERENCE_PACKAGES.map(async (referencePackage) => {
    const { entryPoints, tsconfig } = referencePluginOptions(referencePackage);
    const count = await referenceProblems({
      entryPoints: entryPoints.map(fromSite),
      tsconfig: fromSite(tsconfig),
    });
    return { name: referencePackage.name, count };
  }),
);

const failing = problems.filter(({ count }) => count > 0);
for (const { name, count } of failing) {
  console.error(
    `${name}: ${count} exports without documentation, unreachable or with broken links`,
  );
}
process.exitCode = failing.length > 0 ? 1 : 0;
