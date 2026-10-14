import { icon } from '../create.tsx'

/* جديدة — تشغيل/بدء: دايرة، والمثلث بلون التمييز (زي ui-film) */
export default icon('ui-play', 'تشغيل', [
  ['defs', {}],
  ['circle', { cx: '16', cy: '16', r: '13.2', fill: 'currentColor' }],
  ['path', { fill: 'var(--qi-accent,#E8A94F)', stroke: 'var(--qi-accent,#E8A94F)', strokeWidth: '2.4', strokeLinejoin: 'round', strokeLinecap: 'round', d: 'M13.2 10.8v10.4l8.4-5.2Z' }],
])
