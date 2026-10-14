"""
تفريغ الصوت بـ Whisper على الجهاز — `scripts/voice-check.ts` بيشغّله.

    .whisper/bin/python scripts/whisper.py jobs.json out.json

`jobs.json` = [{"id": "...", "audio": "<مسار mp3>"}]. الموديل بيتحمّل مرة
واحدة للكل. لكل ملف: الكلمات بتوقيتها ودرجة الثقة.

مافيش `initial_prompt` ولا كلام سابق — أي تلميح بالنص الصح بيخلّي الموديل
يكتب الكلمة الصح حتى لو اتنطقت غلط، والفحص كله قايم على إنه مايعرفش.
"""

import json
import os
import subprocess
import sys
import time

import numpy as np


def decode(path):
    """mp3 ← ١٦ كيلوهرتز مونو بـ ffmpeg بتاع المشروع (PyAV بتاع faster-whisper بيقع مع النسخ الجديدة)"""
    ff = os.environ.get("FFMPEG", "ffmpeg")
    raw = subprocess.run(
        [ff, "-v", "error", "-i", path, "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
        check=True,
        capture_output=True,
    ).stdout
    return np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0


def load_model():
    from faster_whisper import WhisperModel

    name = os.environ.get("WHISPER_MODEL", "large-v3")
    try:
        return WhisperModel(name, device="cuda", compute_type="float16"), "cuda"
    except Exception as err:  # كارت الشاشة مش مدعوم/مش متاح — نكمّل على المعالج
        print(f"cuda غير متاح ({err}) — هنكمّل على المعالج", file=sys.stderr)
        return WhisperModel(name, device="cpu", compute_type="int8"), "cpu"


def main():
    jobs_path, out_path = sys.argv[1], sys.argv[2]
    with open(jobs_path, encoding="utf-8") as f:
        jobs = json.load(f)

    model, device = load_model()
    print(f"whisper · {device}", file=sys.stderr)
    out = {}
    for job in jobs:
        t0 = time.time()
        segments, _ = model.transcribe(
            decode(job["audio"]),
            language="ar",
            beam_size=5,
            word_timestamps=True,
            condition_on_previous_text=False,
            vad_filter=False,
        )
        words = []
        for seg in segments:
            for w in seg.words or []:
                words.append({"w": w.word.strip(), "start": round(w.start, 3), "end": round(w.end, 3), "p": round(w.probability, 3)})
        out[job["id"]] = words
        print(f"  ✓ {job['id']}  {len(words)} كلمة  {time.time() - t0:.1f}ث", file=sys.stderr)

    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(out, f, ensure_ascii=False)


if __name__ == "__main__":
    main()
