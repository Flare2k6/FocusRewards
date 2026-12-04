/* Keep a deployable website/app together; Blender sources stay in art/animation. */
const fs = require('node:fs');
const path = require('node:path');
const site = path.resolve(__dirname, '..');
const output = path.resolve(site, '..', 'FocusRewards-Release', 'website');
fs.mkdirSync(output, { recursive: true });
for (const name of fs.readdirSync(site)) {
  const source = path.join(site, name);
  if (fs.statSync(source).isFile() && /\.(html|js|css)$/.test(name)) fs.copyFileSync(source, path.join(output, name));
}
for (const name of ['pages','studio','assets','tools','tests']) fs.cpSync(path.join(site,name),path.join(output,name),{ recursive:true });
fs.mkdirSync(path.join(output,'docs'),{recursive:true});
for (const name of ['PARENT_STORY_VERIFICATION_2026-12-04.md']) if(fs.existsSync(path.join(site,'docs',name))) fs.copyFileSync(path.join(site,'docs',name),path.join(output,'docs',name));
console.log('Website and app release: ' + output);
