import numpy as np
from models.fourpl import fourpl

def predict_curve(xs, params):
    A = params["A"]
    B = params["B"]
    C = params["C"]
    D = params["D"]

    xs = np.array(xs)

    ys = fourpl(xs, A, B, C, D)

    return ys.tolist()