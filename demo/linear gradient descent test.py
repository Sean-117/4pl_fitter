import numpy as np

# 生成一些数据 y = 2x + 1 + 噪声
np.random.seed(0)
x = np.linspace(0, 10, 100)
y = 2 * x + 1 + np.random.randn(100) * 1.0  # 加点噪声

# 初始化参数
w = 0.0
b = 0.0
lr = 0.01     # 学习率
epochs = 200  # 迭代轮数
N = len(x)

for i in range(epochs):
    # ------ Forward ------
    y_hat = w * x + b
    loss = np.mean(0.5 * (y_hat - y)**2)

    # ------ Gradients ------
    dw = np.mean((y_hat - y) * x)
    db = np.mean(y_hat - y)

    # ------ Update ------
    w -= lr * dw
    b -= lr * db

    if i % 20 == 0:
        print(f"epoch {i}, loss={loss:.4f}, w={w:.4f}, b={b:.4f}")

print("\n训练结束：")
print("最终拟合结果： w =", w, ", b =", b)

# -*- coding: utf-8 -*-
"""
线性回归（y = wx + b），用梯度下降学习 w、b，并用动画展示拟合过程 + 损失曲线
A 方案：直接保存为 GIF（使用 PillowWriter，无需 ffmpeg）
"""

import numpy as np
import matplotlib
# 如果在服务器或无图形界面环境，取消下一行注释：
# matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.animation import FuncAnimation, PillowWriter

# =============== 1. 生成数据 ===============
np.random.seed(42)
N = 100
x = np.linspace(0, 10, N)
true_w, true_b = 2.0, 1.0
noise = np.random.randn(N) * 1.0      # 高斯噪声
y = true_w * x + true_b + noise

# =============== 2. 初始化参数与超参数 ===============
w = -1.5
b = 5.0
lr = 0.01          # 学习率（可试 0.001 / 0.05 比较效果）
epochs = 200       # 迭代轮数（动画帧数）

# 记录历史
loss_hist, w_hist, b_hist = [], [], []

# 预计算每一步（让动画更流畅）
for t in range(epochs):
    y_hat = w * x + b
    loss = 0.5 * np.mean((y_hat - y) ** 2)  # 1/2 MSE
    loss_hist.append(float(loss))
    w_hist.append(float(w))
    b_hist.append(float(b))

    # 梯度（推导：dL/dw = mean((y_hat - y)*x), dL/db = mean(y_hat - y)）
    dw = np.mean((y_hat - y) * x)
    db = np.mean(y_hat - y)

    # 更新
    w -= lr * dw
    b -= lr * db

# =============== 3. 准备画布 ===============
fig, (ax_line, ax_loss) = plt.subplots(1, 2, figsize=(10, 4))

# 左图：散点 + 拟合直线
ax_line.scatter(x, y, s=20, c="#1f77b4", alpha=0.75, label="数据点")
(line_fit,) = ax_line.plot([], [], 'r-', lw=2, label="拟合直线")
ax_line.set_xlabel("自变量 x")
ax_line.set_ylabel("因变量 y")
ax_line.legend(loc="upper left")

# 右图：损失曲线
(loss_line,) = ax_loss.plot([], [], 'g-', lw=2)
ax_loss.set_xlabel("迭代步 (epoch)")
ax_loss.set_ylabel("损失 L")
ax_loss.set_xlim(0, epochs)
ax_loss.set_ylim(0, max(loss_hist) * 1.05)

# 轴范围
x_min, x_max = float(x.min()), float(x.max())
ax_line.set_xlim(x_min - 0.5, x_max + 0.5)
y_min, y_max = float(y.min()), float(y.max())
y_span = y_max - y_min
ax_line.set_ylim(y_min - 0.2 * y_span, y_max + 0.2 * y_span)

# =============== 4. 动画函数 ===============
def init():
    line_fit.set_data([], [])
    loss_line.set_data([], [])
    ax_line.set_title("线性回归：梯度下降拟合过程")
    ax_loss.set_title("训练损失曲线")
    return line_fit, loss_line

def update(frame):
    w_t = w_hist[frame]
    b_t = b_hist[frame]

    # 拟合直线
    x_line = np.array([x_min - 0.5, x_max + 0.5])
    y_line = w_t * x_line + b_t
    line_fit.set_data(x_line, y_line)

    # 损失曲线
    steps = np.arange(frame + 1)
    loss_line.set_data(steps, loss_hist[: frame + 1])

    # 动态标题
    ax_line.set_title(f"线性回归：梯度下降拟合过程\nstep={frame:03d}, w={w_t:.3f}, b={b_t:.3f}")
    ax_loss.set_title(f"训练损失曲线（当前 L={loss_hist[frame]:.4f}）")
    return line_fit, loss_line

anim = FuncAnimation(fig, update, frames=epochs, init_func=init, blit=True, interval=40)

# =============== 5. 保存为 GIF ===============
gif_path = "linear_regression_gradient_descent.gif"
writer = PillowWriter(fps=25)  # 25 帧每秒
anim.save(gif_path, writer=writer)
print(f"已保存：{gif_path}")