# Microsoft Edge neural Hindi voice, called directly from this server (no public Space in between)
import sys, asyncio, edge_tts
text, voice, rate, pitch, out = sys.argv[1], sys.argv[2], int(float(sys.argv[3])), int(float(sys.argv[4])), sys.argv[5]
async def main():
    for k in range(4):
        try:
            await edge_tts.Communicate(text, voice, rate=f"{rate:+d}%", pitch=f"{pitch:+d}Hz").save(out); return
        except Exception as e:
            print("tts retry", k, e, file=sys.stderr); await asyncio.sleep(2 + 3 * k)
    raise SystemExit(1)
asyncio.run(main())
