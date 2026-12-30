import asyncio, pygame
from js import nextArtworkInput, artworkRunning, artworkReady, artworkError
import sketch

async def main():
    sketch.setup(enable_audio=False)
    sketch.draw()
    artworkReady()
    try:
        loop = asyncio.get_running_loop()
        deadline = loop.time()
        while artworkRunning():
            while True:
                action = nextArtworkInput()
                if not action: break
                x, y = map(float, action.split(','))
                sketch.mouse_x, sketch.mouse_y = x,y
                sketch.mouse_pressed()
            sketch.draw()
            deadline += 1/60
            now = loop.time()
            if deadline < now: deadline = now
            await asyncio.sleep(max(0, deadline-now))
    finally:
        if sketch.snd_channel is not None: sketch.snd_channel.stop()
        pygame.quit()

await main()
