const path = require('path');
const esbuild = require('esbuild');

const entryContent = `
import { runDomainTests } from './tests/domain.test';
import { runPersistenceAndIntegrationTests } from './tests/persistenceAndIntegration.test';
import { runM3Tests } from './tests/m3EntryDashboardProfile.test';
import { runM4Tests } from './tests/m4TrainingRoom.test';
import { runM5Tests } from './tests/m5CaloriesAnalyticsReports.test';
import { runM6Tests } from './tests/m6SyncAndAuth.test';
import { runM7Tests } from './tests/m7NormalizedSync.test';

(async () => {
  const domainCount = runDomainTests();
  const persistCount = runPersistenceAndIntegrationTests();
  const m3Count = runM3Tests();
  const m4Count = runM4Tests();
  const m5Count = runM5Tests();
  const m6Count = await runM6Tests();
  const m7Count = await runM7Tests();
  console.log(\`\\nTOTAL PASSED: \${domainCount + persistCount + m3Count + m4Count + m5Count + m6Count + m7Count} test cases.\`);
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
`;

const result = esbuild.buildSync({
  stdin: {
    contents: entryContent,
    resolveDir: process.cwd(),
    loader: 'ts',
  },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  write: false,
  nodePaths: [path.join(process.cwd(), 'node_modules')],
});

const runnerFn = new Function('require', 'module', 'exports', result.outputFiles[0].text);
const mod = { exports: {} };
runnerFn(require, mod, mod.exports);
