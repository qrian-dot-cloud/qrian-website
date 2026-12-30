from browser_canvas import *
import time
import math
import pygame

# During the development of Pay to Spin: Circuit STOP, 
# ChatGPT (OpenAI, 2025) was used as a conversational programming and writing aid.
 
# The tool supported iterative problem-solving, code debugging, and reflection on conceptual framing. Typical prompts included:
#“How can I create a rotating text system inside a circular area using sin and cos in Python?”
#“How do I subtract money in fixed £0.10 steps without floating-point errors?”
#“How can I link interaction (clicking and waiting) to procedural text behaviour?”
#“How can I structure a washing machine shape using repeated text instead of graphics?”
#“How can I trigger different sound loops for washer and dryer modes and fade them out smoothly?”
#“How do I explain procedural text and interaction clearly in an MA/MFA documentation format?”
#“How can glitch be used subtly, without changing fonts or sizes, to suggest instability?”
#“How should I reference digital poetry and concrete poetry in relation to interactive text systems?”

# =======================
# GRID / TEXT ART SETTINGS
# =======================
CELL = 15
COLS = 70
ROWS = 50

GRID_X0 = 1280 // 4
GRID_Y0 = 720 // 6

PHRASE = "circuit stop "

# Solid text block (washer body)
BLOCK_LEFT   = 8
BLOCK_RIGHT  = 58
BLOCK_TOP    = 4
BLOCK_BOTTOM = 38

# Hollow circular door (grid coords)
GCX = (BLOCK_LEFT + BLOCK_RIGHT) // 2
GCY = (BLOCK_TOP + BLOCK_BOTTOM) // 2

DOOR_R = 14
DOOR_SQUASH = 1.5
DOOR_RING = 1

# Convert door centre to pixel coords (for clothes)
PX_CX = GRID_X0 + GCX * CELL
PX_CY = GRID_Y0 + GCY * CELL

# Clothes motion scaling
CLOTHES_SHIFT_X = -180
CLOTHES_SCALE = 0.43
SAFE_R_PX = (DOOR_R - 3) * CELL * CLOTHES_SCALE

low_balance_msg_time = 0.0
SHOW_MSG_DURATION = 2.5  # seconds

# =======================
# MONEY / UI
# =======================
balance = 0.0
selected_cycle = None  # "eco", "general", "extra", "15-mins", "60-mins"

CYCLES = [
    ("eco",     3.70, "£3.70 eco wash"),
    ("general", 4.20, "£4.20 general wash"),
    ("extra",   4.70, "£4.70 extra wash"),
    ("60-mins", 2.20, "£2.20 full cycle 60-mins"),
    ("15-mins", 0.60, "£0.60 last blast 15-mins"),
]

# Buttons (x, y, w, h)
BTN_COIN_1   = (720, 90, 150, 50)
BTN_COIN_2   = (900, 90, 150, 50)
BTN_COIN_5   = (1080, 90, 150, 50)

BTN_ECO      = (920, 200, 300, 50)
BTN_GENERAL  = (920, 260, 300, 50)
BTN_EXTRA    = (920, 320, 300, 50)

BTN_15MINS   = (920, 400, 300, 50)
BTN_60MINS   = (920, 460, 300, 50)

BTN_START    = (920, 540, 300, 100)

# =======================
# CLOTHES CONTENT
# =======================
ITEMS = ["socks", "jumpers", "trousers", "pants", "towels", "jacket"]
particles = []

# =======================
# STATE
# =======================
state = "IDLE"
spin_start = 0.0
drum_angle = 0.0

current_spin_duration = 20.0
spin_mode = "WASH"   # "WASH" or "DRY"
final_elapsed = 0.0

# --- SPIN STATUS in £0.10 units (integers, no float drift)
spin_units_start = 0       # e.g. £4.20 -> 42
spin_units_now = 0
tick_interval_sec = 0.25   # seconds per £0.10 tick (computed per cycle)

# =======================
# SOUND (pygame only)
# =======================
WASHER_WAV = "sound_washer_final_.wav"
DRYER_WAV  = "sound_dryer_final_.wav"

snd_wash = None
snd_dry = None
snd_channel = None

FADE_MS = 1200   # 1.2 sec fade out
SND_VOL = 0.75   # 0.0 to 1.0


# =======================
# SETUP
# =======================
def setup(enable_audio=True):
    global particles, cached_block
    global snd_wash, snd_dry, snd_channel

    create_canvas(1280, 720)
    frame_rate(60)

    # lock: washer body uses monospace
    text_font("Courier New")
    cached_block = build_block_with_hollow()

    particles = []
    for i, w in enumerate(ITEMS):
        particles.append({
            "word": w,
            "off": (TWO_PI * i) / len(ITEMS),
            "base_r": (5.5 + i * 1.0) * CELL,
            "wobble": (0.9 + (i % 3) * 0.4) * CELL,
            "wspd": 1.4 + i * 0.22,
            "self": 1.2 + (i % 4) * 0.45,
            "size": 26 + (i % 3) * 6
        })

    # pygame sound init/load
    if enable_audio:
        setup_audio()


def setup_audio():
    global snd_wash, snd_dry, snd_channel

    if snd_channel is not None:
        return True

    try:
        pygame.mixer.init()

        snd_wash = pygame.mixer.Sound(WASHER_WAV)
        snd_dry = pygame.mixer.Sound(DRYER_WAV)

        snd_wash.set_volume(SND_VOL)
        snd_dry.set_volume(SND_VOL)

        snd_channel = pygame.mixer.Channel(0)

        return True

    except Exception as e:
        print("pygame sound init/load failed:", e)

        snd_wash = None
        snd_dry = None
        snd_channel = None

        return False


# =======================
# BUILD STATIC TEXT BLOCK
# =======================
def build_block_with_hollow():
    grid = [[" " for _ in range(COLS)] for _ in range(ROWS)]
    idx = 0

    def next_char():
        nonlocal idx
        ch = PHRASE[idx]
        idx = (idx + 1) % len(PHRASE)
        return ch

    for y in range(BLOCK_TOP, BLOCK_BOTTOM + 1):
        for x in range(BLOCK_LEFT, BLOCK_RIGHT + 1):
            grid[y][x] = next_char()

    for y in range(BLOCK_TOP, BLOCK_BOTTOM + 1):
        for x in range(BLOCK_LEFT, BLOCK_RIGHT + 1):
            dx = x - GCX
            dy = (y - GCY) * DOOR_SQUASH
            d = math.sqrt(dx*dx + dy*dy)
            if d < DOOR_R:
                grid[y][x] = " "

    if DOOR_RING > 0:
        for y in range(BLOCK_TOP, BLOCK_BOTTOM + 1):
            for x in range(BLOCK_LEFT, BLOCK_RIGHT + 1):
                dx = x - GCX
                dy = (y - GCY) * DOOR_SQUASH
                d = math.sqrt(dx*dx + dy*dy)
                if abs(d - DOOR_R) <= DOOR_RING:
                    grid[y][x] = next_char()

    return ["".join(row) for row in grid]

def draw_ascii(lines):
    text_font("Courier New")
    fill(0, 0, 0, 255)
    text_size(16)

    y = GRID_Y0
    for line in lines:
        text(line, GRID_X0, y)
        y += CELL

# =======================
# HELPERS
# =======================
def hit(btn, mx, my):
    x, y, w, h = btn
    return (mx >= x and mx <= x + w and my >= y and my <= y + h)

def draw_button(btn, label, enabled=True, selected=False):
    x, y, w, h = btn
    if not enabled:
        fill(220)
    elif selected:
        fill(200)
    else:
        fill(245)
    rect(x, y, w, h)

    text_font("Ariel")
    text_size(18)
    fill(0, 0, 0, 255)
    text(label, x + 16, y + 32)

def get_selected_price():
    if selected_cycle is None:
        return None
    for key, price, _label in CYCLES:
        if key == selected_cycle:
            return price
    return None

def is_dry_cycle(cycle_key):
    return cycle_key in ["15-mins", "60-mins"]

def duration_from_cycle(cycle_key):
    # (your latest mapping idea — consistent + readable)
    # WASH
    if cycle_key == "eco":     return 10.0
    if cycle_key == "general": return 12.0
    if cycle_key == "extra":   return 14.0
    # DRY
    if cycle_key == "15-mins": return 5.0
    if cycle_key == "60-mins": return 20.0
    return 10.0

# =======================
# SOUND HELPERS (pygame)
# =======================
def start_cycle_sound():
    if snd_channel is None:
        return

    snd_channel.stop()  # no overlap

    if spin_mode == "WASH" and snd_wash is not None:
        snd_channel.play(snd_wash, loops=-1)  # loop during spin
    elif spin_mode == "DRY" and snd_dry is not None:
        snd_channel.play(snd_dry, loops=-1)

def fadeout_cycle_sound():
    if snd_channel is None:
        return
    snd_channel.fadeout(FADE_MS)

# =======================
# CLOTHES
# =======================
def draw_clothes(elapsed, spinning=True):
    global drum_angle

    if spinning:
        t = min(1.0, elapsed / current_spin_duration)
        drum_angle += 0.08 + 0.22 * t

    text_font("Ariel")
    fill(0, 0, 0, 255)

    for p in particles:
        wob = p["wobble"] * math.sin(elapsed * p["wspd"] + p["off"] * 2.0)
        r = (p["base_r"] + wob) * CLOTHES_SCALE
        r = max(24, min(r, SAFE_R_PX))

        a = drum_angle + p["off"]
        x = PX_CX + CLOTHES_SHIFT_X + (r * math.cos(a))
        y = PX_CY + (r * math.sin(a))

        self_rot = (drum_angle * p["self"]) + elapsed * 0.8

        push_matrix()
        translate(x, y)
        rotate(self_rot)
        text_size(p["size"])
        text(p["word"], -len(p["word"]) * 8, 10)
        pop_matrix()

# =======================
# WATER / AIR GLITCH
# =======================
def draw_layered_word_glitch(elapsed):
    p = min(1.0, elapsed / current_spin_duration)

    word = "WATER" if spin_mode == "WASH" else "AIR"

    cx = PX_CX + CLOTHES_SHIFT_X
    cy = PX_CY

    text_font("Ariel")
    text_size(44)

    base_x = cx - len(word) * 10
    base_y = cy + 10

    if word == "WATER":
        base_x -= 18  # optical centring for WATER only

    fill(0, 0, 0, 255)
    text(word, base_x, base_y)

    layers = 6
    max_off = 2 + 7 * p

    for _ in range(layers):
        dx = random(-max_off, max_off)
        dy = random(-max_off * 0.6, max_off * 0.6)
        fill(0, 0, 0, 80)
        text(word, base_x + dx, base_y + dy)

# =======================
# STATIC CLOTHES (IDLE)
# =======================
def draw_static_clothes_neat():
    cx = PX_CX + CLOTHES_SHIFT_X
    cy = PX_CY

    layout = [
        (40, 30), (-30, -20),
        (-100, 25), (20, 55),
        (-90, 70), (-40, 100),
    ]

    text_font("Ariel")
    fill(0)

    for i, p in enumerate(particles):
        if i >= len(layout):
            break
        dx, dy = layout[i]
        text_size(p["size"])
        text(p["word"], cx + dx, cy + dy)

# =======================
# START SPIN
# =======================
def start_spin():
    global state, spin_start, drum_angle, balance
    global current_spin_duration, spin_mode, final_elapsed
    global low_balance_msg_time
    global spin_units_start, spin_units_now, tick_interval_sec

    price = get_selected_price()
    if price is None:
        return
    if balance < price:
        low_balance_msg_time = time.time()
        return

    balance = round(balance - price, 2)

    # mode + duration
    spin_mode = "DRY" if is_dry_cycle(selected_cycle) else "WASH"
    current_spin_duration = duration_from_cycle(selected_cycle)

    # SPIN STATUS in £0.10 units (integer)
    spin_units_start = int(round(price * 10))  # £0.10 units
    spin_units_now = spin_units_start

    # tick interval derived from duration (so speed varies by cycle)
    # prevents float drift and guarantees ending at £0.00
    if spin_units_start <= 0:
        tick_interval_sec = current_spin_duration
    else:
        tick_interval_sec = current_spin_duration / float(spin_units_start)

    state = "SPINNING"
    spin_start = time.time()
    drum_angle = 0.0

    start_cycle_sound()

# =======================
# DRAW
# =======================
def draw():
    global state, final_elapsed
    global spin_units_now

    background(255)

    text_font("Ariel")
    fill(0, 0, 0, 255)
    text_size(40)
    text("PAY TO SPIN", 10, 45)
    text_size(18)
    text("I am sorry if the machine already contains a lot of the dust.", 10, 70)
    text("I am sorry in advance as there is a possiblity not to be washed or dried well.", 10, 90)
    text("If that happens, do not hesitate to spin again, with your own extra payment.", 10, 110)
    text("If you have any questions or concerns, please do not hesitate to contact us.", 10, 130)
    text("We are always here to support you.", 10, 150)

    text_size(26)
    text("NOTICE", 10, 590)
    text_size(13)
    text("NEXT RENT DUE: £1235.99", 10, 610)
    text("YOUR CLEANING ROTA IS COMING", 10, 630)
    text("WE CHECK YOUR KITCHEN EVERY MONTH", 10, 650)
    text("GUESTS ARE NOT PERMITTED TO STAY OVERNIGHT", 10, 670)
    text("FOR MORE THAN 3 NIGHTS IN ANY GIVEN 7 DAY PERIOD", 10, 690)

    text("WASHER", 1040, 190)
    text("DRYER", 1045, 390)

    draw_ascii(cached_block)

    # balance display
    text_font("Ariel")
    fill(0, 0, 0, 255)
    text_size(18)
    text(f"BALANCE: £{balance:.2f}", 720, 75)

    price = get_selected_price()

    # COST (idle) or STATUS (spinning)
    if state == "SPINNING":
        elapsed = time.time() - spin_start

        # ticks done based on interval -> always exact £0.10 steps
        if tick_interval_sec <= 0:
            ticks_done = 0
        else:
            ticks_done = int(elapsed / tick_interval_sec)

        ticks_done = min(spin_units_start, ticks_done)
        spin_units_now = max(0, spin_units_start - ticks_done)

        text(f"SPIN STATUS: £{spin_units_now / 10:.2f}", 900, 75)

    else:
        if price is None:
            text("CYCLE: CHOOSE ONE", 900, 75)
        else:
            text(f"SPIN COST: £{price:.2f}", 900, 75)

    # buttons
    draw_button(BTN_COIN_1, "REFILL £10", enabled=(state != "SPINNING"))
    draw_button(BTN_COIN_2, "REFILL £20", enabled=(state != "SPINNING"))
    draw_button(BTN_COIN_5, "REFILL £40", enabled=(state != "SPINNING"))

    draw_button(BTN_ECO,     "£3.70 ECO WASH",           enabled=(state != "SPINNING"), selected=(selected_cycle == "eco"))
    draw_button(BTN_GENERAL, "£4.20 EXTRA WASH",         enabled=(state != "SPINNING"), selected=(selected_cycle == "general"))
    draw_button(BTN_EXTRA,   "£4.70 EXTRA WASH & RINSE", enabled=(state != "SPINNING"), selected=(selected_cycle == "extra"))

    draw_button(BTN_60MINS,  "£2.20 FULL CYCLE 60-MINS", enabled=(state != "SPINNING"), selected=(selected_cycle == "60-mins"))
    draw_button(BTN_15MINS,  "£0.60 LAST BLAST 15-MINS", enabled=(state != "SPINNING"), selected=(selected_cycle == "15-mins"))

    can_start = (state != "SPINNING") and (price is not None) and (balance >= price)
    draw_button(BTN_START, "START SPIN", enabled=can_start)

    # Low balance message (temporary)
    if low_balance_msg_time > 0:
        dt = time.time() - low_balance_msg_time
        if dt < SHOW_MSG_DURATION:
            text_font("Ariel")
            fill(0)
            text_size(13)
            text("YOUR BALANCE IS TOO LOW.", 965, 530)

    # Animation
    if state == "SPINNING":
        elapsed = time.time() - spin_start

        draw_layered_word_glitch(elapsed)
        draw_clothes(elapsed, spinning=True)

        text_font("Ariel")
        fill(0, 0, 0, 255)
        text_size(16)
        text("SPINNING…", 600, 160)

        if elapsed > current_spin_duration:
            fadeout_cycle_sound()   # smooth fade
            final_elapsed = elapsed
            state = "DONE!"

    elif state == "DONE!":
        draw_clothes(final_elapsed, spinning=False)

        text_font("Ariel")
        fill(0, 0, 0, 255)
        text_size(16)
        text("DONE!", 630, 160)

    else:
        draw_static_clothes_neat()

# =======================
# MOUSE
# =======================
def mouse_pressed():
    global balance, selected_cycle

    if state == "SPINNING":
        return

    if hit(BTN_COIN_1, mouse_x, mouse_y):
        balance = round(balance + 10.0, 2); return
    if hit(BTN_COIN_2, mouse_x, mouse_y):
        balance = round(balance + 20.0, 2); return
    if hit(BTN_COIN_5, mouse_x, mouse_y):
        balance = round(balance + 40.0, 2); return

    if hit(BTN_ECO, mouse_x, mouse_y):
        selected_cycle = "eco"; return
    if hit(BTN_GENERAL, mouse_x, mouse_y):
        selected_cycle = "general"; return
    if hit(BTN_EXTRA, mouse_x, mouse_y):
        selected_cycle = "extra"; return
    if hit(BTN_15MINS, mouse_x, mouse_y):
        selected_cycle = "15-mins"; return
    if hit(BTN_60MINS, mouse_x, mouse_y):
        selected_cycle = "60-mins"; return

    if hit(BTN_START, mouse_x, mouse_y):
        start_spin(); return


