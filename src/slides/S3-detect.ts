import { sectionOpener } from '../deck/sectionOpener';

export default sectionOpener({
  id: 'S3-detect',
  title: 'Mitigation 1: detect',
  subtitle: 'Guard models that classify text before the agent acts on it.',
  notes: 'About 10 seconds. The mitigations go from weakest to strongest, and detection comes first because it is the one most teams reach for.',
});
