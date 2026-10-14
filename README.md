# استوديو قُمرة

فيديوهات شرح وتسويق لمنصة قُمرة من كود: بيلقط اللوحة الحقيقية (app.qumra.cloud)
أو تطبيق التاجر على أندرويد، ويركّب فوقها المشاهد والكلام والصوت، ويصدّر mp4.

```
الدرس ──capture──▶ لقطات ──compile──▶ تايم لاين ──render──▶ mp4
                         ▲                        ▲
                     voice (ElevenLabs)      voice:check (Whisper)
```

## ٣ طرق تشتغل بيها

1. **لوحة التحكم** — `pnpm dashboard` ← http://localhost:3100
   دخول بحسابات للفريق، كل الفيديوهات بحالتها، ووكيل (Claude Agent SDK) تطلب
   منه فيديو بالكلام فيكتب ويبني ويصدّر ويراجع. بيستأذن قبل الصوت (رصيد)
   واللقط (متجر حقيقي). محتاج مفتاح Anthropic API من الإعدادات.
2. **Claude Code** في المشروع — بيقرا `CLAUDE.md` (كل القواعد) وأدوات
   `mcp/server.ts` (متسجّلة في `.mcp.json`).
3. **الطرفية** — الأوامر تحت.

## الأوامر

| | |
| --- | --- |
| `pnpm dev` | صفحات المراجعة: `/?view=course` الكورس والملاحظات · `/?view=icons` الأيقونات |
| `pnpm login` | دخول لوحة قُمرة مرة واحدة (الجلسة في `.auth/`) |
| `pnpm capture <درس>` · `pnpm capture:android <درس>` | اللقط |
| `pnpm voice <درس>` | الصوت — **بيصرف رصيد**، آخر خطوة |
| `pnpm voice:check <درس\|all>` | فحص النطق بـWhisper على الجهاز |
| `pnpm render <درس>` | التصدير (`--fps 2` معاينة) |
| `pnpm batch course` | تصدير بالجملة (٣ مع بعض) |
| `pnpm thumbs` · `pnpm youtube` | صور مصغّرة وعناوين يوتيوب في `out/الكورس/` |
| `node scripts/status.ts` | حالة كل فيديو: لقط · صوت · نطق · تصدير |

## أول مرة

```bash
pnpm install
cp .env.example .env          # مفتاح ElevenLabs
pnpm login                    # دخول لوحة قُمرة
# فحص النطق (اختياري):
uv venv --python 3.12 .whisper
uv pip install --python .whisper/bin/python faster-whisper nvidia-cublas-cu12 "nvidia-cudnn-cu12==9.*"
pnpm dashboard                # أول دخول بيعمل حساب المدير
```

القواعد كلها (النطق، الهوك، الأيقونات، اللقط الآمن) في [`CLAUDE.md`](CLAUDE.md).
