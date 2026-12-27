# file: backend/models/fourpl.py
# ==========================================
# 4PL模型（GraphPad一致）
# y = D + (A-D)/(1 + (x/C)^B)
# ==========================================

import numpy as np


def fourpl(x, A, B, C, D):
    return D + (A - D) / (1.0 + (x / C) ** B)