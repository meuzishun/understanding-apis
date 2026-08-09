/* Every string the interface says comes from content/ui.md through here.
   A missing key renders visibly rather than as "undefined", so a typo in
   the markdown shows up on the page instead of hiding. */

import { UI } from '../data/content.js';

function copy(key, vars){
  let s = UI[key];
  if (s === undefined) return '⟨missing copy: ' + key + '⟩';
  if (vars) for (const k in vars) s = s.split('{' + k + '}').join(vars[k]);
  return s;
}

/* for destinations that take plain text rather than markup */
const text = (key, vars) => copy(key, vars).replace(/<[^>]+>/g, '');

export { copy, text };
