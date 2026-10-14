import { icon, type IconNode } from '../create.tsx'

/* جديدة — جوجل (Google Tag في ريلز الإعلانات) بقالب tech-*: مربّع أبيض والـG بألوانها الأربعة */
const arc = (d: string, stroke: string): IconNode => ['path', { fill: 'none', stroke, strokeWidth: '3.4', d }]

export default icon('tech-google', 'جوجل', [
  ['defs', {}],
  ['rect', { className: 'so-tile', x: '2.0', y: '2.0', width: '28.0', height: '28.0', rx: '7.2', fill: '#FFFFFF', stroke: '#E1E7E8', strokeWidth: '0.8' }],
  ['svg', { x: '7.2', y: '7.2', width: '17.6', height: '17.6', overflow: 'visible', viewBox: '2.9 2.9 18.2 18.2', preserveAspectRatio: 'xMidYMid meet' }, [
    arc('M12.3 12H19.4A7.4 7.4 0 0 1 16.76 17.67', '#4285F4'),
    arc('M16.76 17.67A7.4 7.4 0 0 1 5.94 16.25', '#34A853'),
    arc('M5.94 16.25A7.4 7.4 0 0 1 5.94 7.75', '#FBBC05'),
    arc('M5.94 7.75A7.4 7.4 0 0 1 17.67 7.24', '#EA4335'),
  ]],
])
