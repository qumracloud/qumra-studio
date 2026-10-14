import { type QumraIcon, SocialFacebook, SocialInstagram, SocialLinkedin, SocialYoutube } from '../icons/index.ts'
/* ============================================================================
   حسابات قمرة وأيقوناتها.

   مكان واحد لأن الاتنين بيتكرّروا: كرت الخاتمة في الفيديو، وذيل البوست.
   لو الحسابات اتغيّرت — أو اتزاد واحد — التعديل هنا وبس.

   الأيقونات من طقم قُمرة (`src/icons/`): مربّع بلون المنصة وعلامتها.
   ========================================================================== */

export const SITE = 'qumra.cloud'

export const SOCIAL: { name: string; Icon: QumraIcon }[] = [
  { name: 'إنستجرام', Icon: SocialInstagram },
  { name: 'فيسبوك', Icon: SocialFacebook },
  { name: 'يوتيوب', Icon: SocialYoutube },
  { name: 'لينكدإن', Icon: SocialLinkedin },
]
