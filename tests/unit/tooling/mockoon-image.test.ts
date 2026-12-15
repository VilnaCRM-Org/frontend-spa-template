import fs from 'node:fs';
import path from 'node:path';

const projectRoot = path.resolve(__dirname, '../../..');
const read = (file: string): string => fs.readFileSync(path.join(projectRoot, file), 'utf8');

const dockerfile = read('Mockoon.Dockerfile');
const entrypoint = read('scripts/docker/mockoon-entrypoint.sh');

const copies = [...dockerfile.matchAll(/^COPY (\S+) (\S+)$/gmu)].map(([, source, target]) => ({
  source: source ?? '',
  target: target ?? '',
}));

const commandLines = entrypoint
  .split('\n')
  .map((line) => line.trim())
  .filter((line) => line !== '' && !line.startsWith('#'));

describe('Mockoon image and entrypoint', () => {
  it('installs the Mockoon CLI with Bun, never with npm', () => {
    expect(dockerfile).toContain('RUN bun add --global "@mockoon/cli@${MOCKOON_CLI_VERSION}"');
    expect(dockerfile).toMatch(/^ARG MOCKOON_CLI_VERSION=\d+\.\d+\.\d+$/mu);
    expect(dockerfile).not.toMatch(/\bnpm\b|\bnpx\b|\byarn\b|\bpnpm\b/u);
  });

  it('imports the checksum-verified spec at build time, in the same layer as the check', () => {
    expect(dockerfile).toContain(
      [
        'RUN echo "${OPENAPI_SPEC_SHA256}  /app/data.yaml" | sha256sum -c - \\',
        '    && mockoon-cli import --input /app/data.yaml --output /app/base.json',
      ].join('\n')
    );
  });

  it('downloads the spec at the OPENAPI_SPEC_VERSION pin the template declares', () => {
    const version = /^OPENAPI_SPEC_VERSION=(\S+)$/mu.exec(read('.env.example'))?.[1];

    expect(version).toMatch(/^v\d+\.\d+\.\d+$/u);
    const specUrl = [
      'https://raw.githubusercontent.com/VilnaCRM-Org/user-service',
      version ?? '',
      '.github/openapi-spec/spec.yaml',
    ].join('/');

    expect(dockerfile).toContain(`ADD ${specUrl} /app/data.yaml`);
  });

  it('copies only the Bun installer and the entrypoint, both existing', () => {
    expect(copies).toEqual([
      { source: 'scripts/docker/install-bun.sh', target: '/usr/local/bin/install-bun' },
      { source: 'scripts/docker/mockoon-entrypoint.sh', target: '/app/mockoon-entrypoint.sh' },
    ]);
    copies.forEach(({ source }) =>
      expect(fs.existsSync(path.join(projectRoot, source))).toBe(true)
    );
  });

  it('starts through the entrypoint and keeps the health probe on the imported API', () => {
    expect(dockerfile.trimEnd().split('\n').at(-1)).toBe(
      'CMD ["sh", "/app/mockoon-entrypoint.sh"]'
    );
    expect(dockerfile).toContain(
      [
        'HEALTHCHECK --interval=10s --timeout=5s --start-period=30s --retries=3',
        'CMD ["wget", "-q", "-O", "/dev/null", "http://localhost:8080/api/users"]',
      ].join(' ')
    );
  });

  it('fails closed and serves the environment the image imported', () => {
    expect(entrypoint.startsWith('#!/usr/bin/env sh\n')).toBe(true);
    expect(commandLines).toEqual([
      'set -eu',
      'exec mockoon-cli start --data /app/base.json --port 8080',
    ]);
    expect(dockerfile).toContain('--output /app/base.json');
  });
});
