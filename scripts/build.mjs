import fs from 'node:fs/promises';
import Eleventy from '@11ty/eleventy';

// Remove old output so hiding or deleting a formerly published post removes its page.
await fs.rm(new URL('../dist/',import.meta.url),{recursive:true,force:true});
const site=new Eleventy();
await site.write();
