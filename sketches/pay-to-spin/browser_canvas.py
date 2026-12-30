"""Small py5canvas-compatible drawing layer; artwork logic stays in sketch.py."""
import math
from random import uniform as random
from js import artworkCanvas
TWO_PI = math.tau
ctx = artworkCanvas.getContext('2d')
_font = 'Arial'
_size = 16
_fill = 'rgba(0,0,0,1)'
_fps = 60

def create_canvas(w,h):
    artworkCanvas.width = w
    artworkCanvas.height = h
    ctx.textBaseline = 'alphabetic'
    ctx.textAlign = 'left'

def frame_rate(fps):
    global _fps
    _fps = fps

def _colour(*v):
    if len(v)==1: r=g=b=v[0]; a=255
    elif len(v)==2: r=g=b=v[0]; a=v[1]
    elif len(v)==3: r,g,b=v; a=255
    else: r,g,b,a=v
    return f'rgba({r},{g},{b},{a/255})'

def fill(*v):
    global _fill
    _fill = _colour(*v)

def background(*v):
    ctx.save()
    ctx.setTransform(1,0,0,1,0,0)
    ctx.fillStyle = _colour(*v)
    ctx.fillRect(0,0,artworkCanvas.width,artworkCanvas.height)
    ctx.restore()

def text_font(name):
    global _font
    _font = '"Courier New", monospace' if name == 'Courier New' else 'Arial, sans-serif' if name == 'Ariel' else name

def text_size(size):
    global _size
    _size = size

def text(value,x,y):
    ctx.font = f'bold {_size}px {_font}'
    ctx.fillStyle = _fill
    ctx.fillText(str(value),x,y)

def rect(x,y,w,h):
    ctx.fillStyle = _fill
    ctx.fillRect(x,y,w,h)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 1
    ctx.strokeRect(x,y,w,h)

def push_matrix(): ctx.save()
def pop_matrix(): ctx.restore()
def translate(x,y): ctx.translate(x,y)
def rotate(angle): ctx.rotate(angle)
