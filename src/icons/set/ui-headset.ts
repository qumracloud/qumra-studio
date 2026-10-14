import { icon } from '../create.tsx'

/* جديدة — بنفس قاعدة ui-*: جسم currentColor وتفصيلة بلون التمييز (المايك) */
export default icon('ui-headset', 'دعم فني', [
  ['defs', {}],
  ['path', { fill: 'currentColor', fillRule: 'nonzero', d: 'M16 3.6C9.4 3.6 4.2 8.8 4.2 15.4v2.2h3.2v-2.2a8.6 8.6 0 0 1 17.2 0v2.2h3.2v-2.2C27.8 8.8 22.6 3.6 16 3.6Z' }],
  ['rect', { x: '3.4', y: '15', width: '7.4', height: '10.4', rx: '3', fill: 'currentColor' }],
  ['rect', { x: '21.2', y: '15', width: '7.4', height: '10.4', rx: '3', fill: 'currentColor' }],
  ['path', { fill: 'none', stroke: 'var(--qi-accent,#E8A94F)', strokeWidth: '2.4', strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M25 25.2v.4a3 3 0 0 1-3 3h-3.4' }],
  ['rect', { x: '12.8', y: '26.6', width: '6.6', height: '4', rx: '2', fill: 'var(--qi-accent,#E8A94F)' }],
])
