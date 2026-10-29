import { RecordsMasterPane } from './RecordsMasterPane';

/**
 * Records tab screen: a thin shell over `RecordsMasterPane`.
 *
 * The pane holds all list behavior; the tab keeps its own screen name so
 * navigation wiring stays explicit. Records detail never splits (user
 * decision, docs/responsive.md §3), so this shell is the pane's only host.
 */
export function RecordsScreen() {
  return <RecordsMasterPane />;
}
