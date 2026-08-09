/* How a node is classified, and what the inspector calls that class.
   The kind itself is content — it lives beside each note in
   content/notes.md — but the vocabulary and its styling are code:
   every kind here needs a matching .k-<kind> rule in styles/tree.css. */

import { META } from './content.js';

const kindOf = l => (META[l] && META[l].k) || 'fn';

const KIND_LABEL = {
  entry:'entry point', mw:'middleware', ctl:'controller', svc:'application',
  repo:'port', infra:'infrastructure', domain:'domain', io:'edge i/o',
  obs:'observability', tx:'transaction', worker:'worker', data:'detail',
  fn:'function'
};

export { kindOf, KIND_LABEL };
