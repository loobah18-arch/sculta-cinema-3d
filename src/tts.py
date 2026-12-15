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
    rows = []
    for i, line in enumerate(p["lines"]):
        mp3 = out_dir / f"line_{i:02d}.mp3"
        w = await synth_one(line, p.get("voice", "en-US-AndrewNeural"), p.get("rate", "+8%"), mp3)
        rows.append({"index": i, "mp3": str(mp3), "words": w})
        print(f"[tts] {i+1}/{len(p['lines'])} OK", file=sys.stderr)
    print(json.dumps(rows))

if __name__ == "__main__":
    asyncio.run(main())
