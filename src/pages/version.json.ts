import { execSync } from 'node:child_process';

// Deploy verification endpoint: /push compares this SHA against the pushed
// commit. Prerendered at build time, so it stamps the commit that was built.
export function GET() {
  const sha =
    process.env.GIT_SHA ?? execSync('git rev-parse HEAD').toString().trim();
  return new Response(
    JSON.stringify({ sha, builtAt: new Date().toISOString() }),
    { headers: { 'Content-Type': 'application/json' } },
  );
}
