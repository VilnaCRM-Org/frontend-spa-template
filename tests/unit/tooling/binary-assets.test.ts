// @jest-environment @stryker-mutator/jest-runner/jest-env/node

import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { brotliDecompressSync } from 'node:zlib';

const projectRoot = path.resolve(__dirname, '..', '..', '..');

interface BinaryAsset {
  path: string;
  format: 'woff2' | 'ico' | 'png';
  bytes: number;
  sha256: string;
  family?: string;
  weight?: number;
  version?: string;
  copyright?: string;
  license?: string;
  upstream?: string;
  sizes?: number[];
  bitsPerPixel?: number;
  width?: number;
  height?: number;
}

const manifest = JSON.parse(
  readFileSync(path.join(projectRoot, 'config/binary-assets.json'), 'utf8')
) as { assets: BinaryAsset[] };

const fonts = manifest.assets.filter((asset) => asset.format === 'woff2');
const icons = manifest.assets.filter((asset) => asset.format === 'ico');
const images = manifest.assets.filter((asset) => asset.format === 'png');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const read = (relativePath: string): Buffer => readFileSync(path.join(projectRoot, relativePath));

const filesUnder = (directory: string, extension: string): string[] =>
  readdirSync(path.join(projectRoot, directory), { recursive: true, encoding: 'utf8' })
    .filter((name) => name.endsWith(extension))
    .map((name) => path.posix.join(directory, name.split(path.sep).join('/')));

const WOFF2_KNOWN_TAGS = [
  'cmap',
  'head',
  'hhea',
  'hmtx',
  'maxp',
  'name',
  'OS/2',
  'post',
  'cvt ',
  'fpgm',
  'glyf',
  'loca',
  'prep',
  'CFF ',
  'VORG',
  'EBDT',
  'EBLC',
  'gasp',
  'hdmx',
  'kern',
  'LTSH',
  'PCLT',
  'VDMX',
  'vhea',
  'vmtx',
  'BASE',
  'GDEF',
  'GPOS',
  'GSUB',
  'EBSC',
  'JSTF',
  'MATH',
  'CBDT',
  'CBLC',
  'COLR',
  'CPAL',
  'SVG ',
  'sbix',
  'acnt',
  'avar',
  'bdat',
  'bloc',
  'bsln',
  'cvar',
  'fdsc',
  'feat',
  'fmtx',
  'fvar',
  'gvar',
  'hsty',
  'just',
  'lcar',
  'mort',
  'morx',
  'opbd',
  'prop',
  'trak',
  'Zapf',
  'Silf',
  'Glat',
  'Gloc',
  'Feat',
  'Sill',
];

class Woff2Reader {
  private offset = 48;

  constructor(private readonly data: Buffer) {}

  public tables(): Map<string, Buffer> {
    const count = this.data.readUInt16BE(12);
    const compressedLength = this.data.readUInt32BE(20);
    const directory: Array<{ tag: string; length: number }> = [];
    for (let index = 0; index < count; index += 1) {
      directory.push(this.entry());
    }
    const stream = brotliDecompressSync(
      this.data.subarray(this.offset, this.offset + compressedLength)
    );
    const tables = new Map<string, Buffer>();
    let start = 0;
    directory.forEach(({ tag, length }) => {
      tables.set(tag, stream.subarray(start, start + length));
      start += length;
    });
    return tables;
  }

  private entry(): { tag: string; length: number } {
    const flags = this.byte();
    const tag =
      (flags & 63) === 63
        ? this.data.toString('latin1', this.offset, (this.offset += 4))
        : (WOFF2_KNOWN_TAGS[flags & 63] ?? '');
    const length = this.base128();
    const version = (flags >> 6) & 3;
    const transformed = tag === 'glyf' || tag === 'loca' ? version !== 3 : version !== 0;
    return { tag, length: transformed ? this.base128() : length };
  }

  private byte(): number {
    const value = this.data[this.offset] ?? 0;
    this.offset += 1;
    return value;
  }

  private base128(): number {
    let value = 0;
    for (let index = 0; index < 5; index += 1) {
      const byte = this.byte();
      value = value * 128 + (byte & 0x7f);
      if ((byte & 0x80) === 0) {
        return value;
      }
    }
    throw new Error('UIntBase128 longer than five bytes');
  }
}

const windowsNames = (table: Buffer): Map<number, string> => {
  const count = table.readUInt16BE(2);
  const storage = table.readUInt16BE(4);
  const names = new Map<number, string>();
  for (let index = 0; index < count; index += 1) {
    const record = 6 + 12 * index;
    const nameId = table.readUInt16BE(record + 6);
    const start = storage + table.readUInt16BE(record + 10);
    const raw = table.subarray(start, start + table.readUInt16BE(record + 8));
    if (table.readUInt16BE(record) === 3 && !names.has(nameId)) {
      names.set(nameId, Buffer.from(raw).swap16().toString('utf16le'));
    }
  }
  return names;
};

describe('binary asset provenance', () => {
  it('lists every committed font and icon, and nothing that is not committed', () => {
    const committed = [
      ...filesUnder('src/assets/fonts', '.woff2'),
      ...filesUnder('public', '.ico'),
      ...filesUnder('public', '.png'),
    ];

    expect(manifest.assets.map((asset) => asset.path).sort()).toEqual(committed.sort());
  });

  it.each(manifest.assets.map((asset) => [asset.path, asset] as const))(
    '%s matches its recorded size and SHA-256',
    (relativePath, asset) => {
      const data = read(relativePath);

      expect({
        bytes: data.length,
        sha256: createHash('sha256').update(data).digest('hex'),
      }).toEqual({ bytes: asset.bytes, sha256: asset.sha256 });
    }
  );

  it.each(fonts.map((asset) => [asset.path, asset] as const))(
    '%s is the recorded face of an OFL family from its upstream project',
    (relativePath, asset) => {
      const data = read(relativePath);
      const tables = new Woff2Reader(data).tables();
      const names = windowsNames(tables.get('name') ?? Buffer.alloc(6));

      expect(data.toString('latin1', 0, 4)).toBe('wOF2');
      expect({
        family: names.get(1),
        weight: tables.get('OS/2')?.readUInt16BE(4),
        version: names.get(5),
        copyright: names.get(0),
      }).toEqual({
        family: asset.family,
        weight: asset.weight,
        version: asset.version,
        copyright: expect.stringContaining(`${asset.copyright} (${asset.upstream})`),
      });
      expect(asset.license).toBe('OFL-1.1');
    }
  );

  it.each(icons.map((asset) => [asset.path, asset] as const))(
    '%s is an ICO carrying exactly the recorded square bitmaps',
    (relativePath, asset) => {
      const data = read(relativePath);
      const count = data.readUInt16LE(4);
      const entries = Array.from({ length: count }, (_unused, index) => {
        const entry = 6 + 16 * index;
        const size = data[entry] ?? 0;
        const payloadEnd = data.readUInt32LE(entry + 12) + data.readUInt32LE(entry + 8);
        return {
          width: size === 0 ? 256 : size,
          square: data[entry] === data[entry + 1],
          bitsPerPixel: data.readUInt16LE(entry + 6),
          inBounds: payloadEnd <= data.length,
        };
      });

      expect([data.readUInt16LE(0), data.readUInt16LE(2)]).toEqual([0, 1]);
      expect(entries.map((entry) => entry.width)).toEqual(asset.sizes);
      entries.forEach((entry) => {
        expect(entry).toEqual(
          expect.objectContaining({
            square: true,
            bitsPerPixel: asset.bitsPerPixel,
            inBounds: true,
          })
        );
      });
    }
  );

  it.each(images.map((asset) => [asset.path, asset] as const))(
    '%s is a PNG of the recorded dimensions',
    (relativePath, asset) => {
      const data = read(relativePath);

      expect({
        signature: data.subarray(0, 8).equals(PNG_SIGNATURE),
        header: data.toString('latin1', 12, 16),
        width: data.readUInt32BE(16),
        height: data.readUInt32BE(20),
      }).toEqual({ signature: true, header: 'IHDR', width: asset.width, height: asset.height });
    }
  );

  it('keeps the image-compression bot away from every pinned PNG', () => {
    const workflow = read('.github/workflows/image-optimization.yml').toString('utf8');
    const ignoredRoots = (/ignorePaths: '([^']+)'/.exec(workflow)?.[1] ?? '')
      .split(',')
      .filter((pattern) => pattern.endsWith('/**'))
      .map((pattern) => pattern.slice(0, -2));
    const exposed = images.filter(
      ({ path: file }) => !ignoredRoots.some((root) => file.startsWith(root))
    );

    expect(images).not.toHaveLength(0);
    expect(exposed).toEqual([]);
  });
});
