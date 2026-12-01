const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const root = process.cwd();
const mirror = path.join(root, 'mirror');
const archive = '/tmp/echarts-mirror-overlay.tar.gz';
const overlayURL = 'https://www.kimi.com/apiv2-files/sign-obj/kimi-fs%2Ffiles%2Fblob%2F9f22417331304331d667cc9b0dc530f4a7419f643d8a43b83df43424c83280dc?filename=echarts-mirror-overlay-v2.tar.gz&sig=WO6aAB25uh9n1yMQHUbTM_2UOIFrQ7_q6XtmJRx-TTw=&t=o';

function run(command, args, cwd = root) {
  console.log(`\n> ${command} ${args.join(' ')}`);
  execFileSync(command, args, { cwd, stdio: 'inherit' });
}

function removeThumbnailDuplicates() {
  for (const folder of ['data', 'data-gl']) {
    for (const thumb of ['thumb', 'thumb-dark']) {
      const dir = path.join(mirror, 'public', folder, thumb);
      if (!fs.existsSync(dir)) continue;
      for (const name of fs.readdirSync(dir)) {
        if (name.endsWith('.png')) fs.rmSync(path.join(dir, name));
      }
    }
    fs.rmSync(path.join(mirror, 'public', folder, 'thumb-manual'), {
      recursive: true,
      force: true
    });
  }
}

function removeSourceMaps(dir) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) removeSourceMaps(full);
    else if (entry.name.endsWith('.map')) fs.rmSync(full);
  }
}

(async () => {
  fs.rmSync(mirror, { recursive: true, force: true });
  fs.rmSync(path.join(root, 'docs'), { recursive: true, force: true });

  run('git', [
    'clone', '--filter=blob:none', '--no-checkout',
    'https://github.com/apache/echarts-examples.git', 'mirror'
  ]);
  run('git', ['-C', 'mirror', 'checkout', '88ca004030e999073a15303e5fe32462b8fefae2']);

  run('curl', ['-fsSL', '--retry', '3', overlayURL, '-o', archive]);
  const actual = crypto.createHash('sha256').update(fs.readFileSync(archive)).digest('hex');
  const expected = '9f22417331304331d667cc9b0dc530f4a7419f643d8a43b83df43424c83280dc';
  if (actual !== expected) throw new Error(`Overlay checksum mismatch: ${actual}`);
  run('tar', ['-xzf', archive, '-C', mirror]);

  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', '--force'], mirror);
  run('node', ['build/prepare-vendors.js'], mirror);
  run('bash', ['build/download-shell-assets.sh'], mirror);
  removeThumbnailDuplicates();
  removeSourceMaps(path.join(mirror, 'public', 'vendor'));

  run('npm', ['run', 'build'], mirror);
  run('node', ['build/verify-dist.js'], mirror);

  const dist = path.join(mirror, 'dist');
  fs.writeFileSync(path.join(dist, '.nojekyll'), '');
  fs.renameSync(dist, path.join(root, 'docs'));
  console.log('Complete ECharts mirror built successfully in docs/.');
})().catch(error => {
  console.error(error);
  process.exit(1);
});
