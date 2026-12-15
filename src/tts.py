import asyncio, json, sys
from pathlib import Path
import edge_tts

async def synth_one(text, voice, rate, out_mp3):
    last = None
    for attempt in range(4):
        try:
            words, audio = [], bytearray()
            comm = edge_tts.Communicate(text, voice, rate=rate, boundary="WordBoundary")
            async for ch in comm.stream():
                if ch["type"] == "audio": audio.extend(ch["data"])
                elif ch["type"] == "WordBoundary":
                    words.append({"text": ch["text"], "offset": ch["offset"] / 1e7, "duration": ch["duration"] / 1e7})
            if not audio: raise RuntimeError("empty audio")
            out_mp3.write_bytes(audio)
            return words
        except Exception as e:
            last = e
            await asyncio.sleep(0.8 * (attempt + 1))
    raise RuntimeError(f"TTS failed: {last}")

async def main():
    p = json.loads(Path(sys.argv[1]).read_text())
    out_dir = Path(p["outDir"]); out_dir.mkdir(parents=True, exist_ok=True)
    voice = p.get("voice", "en-US-AndrewNeural")
    rate = p.get("rate", "+4%")
    lines = p["lines"]
    sem = asyncio.Semaphore(int(p.get("concurrency", 5)))
    rows = [None] * len(lines)
    done = 0

    async def worker(i, text):
        nonlocal done
        async with sem:
            mp3 = out_dir / f"line_{i:03d}.mp3"
            w = await synth_one(text, voice, rate, mp3)
            rows[i] = {"index": i, "mp3": str(mp3), "words": w}
            done += 1
            if done % 10 == 0 or done == len(lines):
                print(f"[tts] {done}/{len(lines)} OK", file=sys.stderr)

    await asyncio.gather(*(worker(i, line) for i, line in enumerate(lines)))
    print(json.dumps(rows))

if __name__ == "__main__":
    asyncio.run(main())
