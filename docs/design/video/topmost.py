import ctypes, sys
from ctypes import wintypes
sys.stdout.reconfigure(encoding="utf-8", errors="replace")
ctypes.windll.shcore.SetProcessDpiAwareness(2)
U = ctypes.windll.user32
U.SetWindowPos.argtypes = [wintypes.HWND, wintypes.HWND, ctypes.c_int, ctypes.c_int, ctypes.c_int, ctypes.c_int, wintypes.UINT]
U.SetWindowPos.restype = wintypes.BOOL
K = ctypes.windll.kernel32

EnumProc = ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
wins = []


def cb(hwnd, lp):
    pid = wintypes.DWORD()
    U.GetWindowThreadProcessId(hwnd, ctypes.byref(pid))
    h = K.OpenProcess(0x1000, False, pid.value)
    name = ""
    if h:
        buf = ctypes.create_unicode_buffer(260)
        size = wintypes.DWORD(260)
        if K.QueryFullProcessImageNameW(h, 0, buf, ctypes.byref(size)):
            name = buf.value.split(chr(92))[-1]
        K.CloseHandle(h)
    if name.lower() == "electron.exe":
        n = U.GetWindowTextLengthW(hwnd)
        t = ctypes.create_unicode_buffer(n + 1)
        U.GetWindowTextW(hwnd, t, n + 1)
        r = wintypes.RECT()
        U.GetWindowRect(hwnd, ctypes.byref(r))
        ex = U.GetWindowLongW(hwnd, -20)
        wins.append((hwnd, t.value, bool(U.IsWindowVisible(hwnd)), (r.left, r.top, r.right - r.left, r.bottom - r.top), bool(ex & 0x8)))
    return True


U.EnumWindows(EnumProc(cb), 0)
for hwnd, title, vis, rect, top in wins:
    if rect[2] > 20 and rect[3] > 20:
        print("hwnd", hwnd, "title=%r visible=%s rect=%s topmost=%s" % (title, vis, rect, top))
apply = len(sys.argv) > 1 and sys.argv[1] == "raise"
if apply:
    for hwnd, title, vis, rect, top in wins:
        if vis and rect[2] > 20 and rect[3] > 20:
            # HWND_TOPMOST = -1, SWP_NOMOVE|SWP_NOSIZE|SWP_NOACTIVATE = 0x0002|0x0001|0x0010
            U.SetWindowPos(wintypes.HWND(hwnd), wintypes.HWND(-1), 0, 0, 0, 0, 0x0013)
            print("raised", hwnd)
