# Underdog landscape design layout (1280x720) shared by the art build and the proofs. All numbers are design px.
W, H = 1280, 720
CELL = 112
COLS, ROWS = 5, 4
REEL = (360, 168, 360 + COLS * CELL, 168 + ROWS * CELL)        # x0, y0, x1, y1 of the symbol area (560 x 448)
FLOOR = (27, 21, 36)                                            # flat board ground #1B1524 (brightness ~25/255)
# frame.png source geometry (art/cut/frame/frame.png, 994 x 870): opening and 9-slice cuts
FRAME_SRC_INNER = (103, 162, 887, 833)
FRAME_SRC_CUTS = (200, 850, 230, 780)                           # x1, x2, y1, y2: outside these lie the four corners
FRAME_S = 0.405                                                 # design px per source px for the corners
FRAME_OUT = (REEL[0] - round(103 * FRAME_S), REEL[1] - round(162 * FRAME_S),
             REEL[2] + round((994 - 887) * FRAME_S), REEL[3] + round((870 - 833) * FRAME_S))   # 318,102,963,631
LINTEL_TOP = FRAME_OUT[1]
TAG_X = (REEL[0] + 1.5 * CELL, REEL[0] + 2.5 * CELL, REEL[0] + 3.5 * CELL)   # above reels 2, 3, 4
TAG_Y, TAG_D = 149, 37
LOGO = (64, 12, 252)                                            # x, y, width (19.5 % of the screen width)
BAR_TOP = int(H * 0.87)
