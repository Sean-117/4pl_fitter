' file: Algorithms/LevenbergMarquardt.vb
Imports Microsoft.VisualBasic.Logging
Imports Windows.Win32.System

Public Class LevenbergMarquardt4PL

    ' =========================================================
    ' 4PL model (GraphPad compatible)
    ' y = D + (A - D) / (1 + (x / C)^B)
    ' =========================================================

    ' ===================== 对外接口 =====================
    Public Shared Function Fit(
        x() As Double,
        y() As Double,
        p0 As FourPLParam,
        ByRef r2 As Double,
        ByRef ciLow() As Double,
        ByRef ciHigh() As Double,
        ByRef adjR2 As Double,
        ByRef aic As Double,
        ByRef rmse As Double,
        Optional fixA As Boolean = False,
        Optional fixD As Boolean = False
    ) As FourPLParam

        ' -------- 数据过滤（严格统计假设：仅去除非正值）--------
        Dim data = x.
            Select(Function(xi, i) New With {.x = xi, .y = y(i)}).
            Where(Function(d) d.x > 0 AndAlso d.y > 0).
            ToArray()

        Dim xv = data.Select(Function(d) d.x).ToArray()
        Dim yv = data.Select(Function(d) d.y).ToArray()

        Dim p As FourPLParam = p0

        Dim lambda As Double = 0.01
        Dim lastSSE As Double = Double.MaxValue

        ' ---------------- LM 主循环 ----------------
        For iter = 1 To 200

            Dim r = Residuals(xv, yv, p)
            Dim J = Jacobian(xv, p, fixA, fixD)

            Dim JT = Transpose(J)
            Dim H = Mul(JT, J)
            Dim g = Mul(JT, r)

            ' Levenberg–Marquardt damping
            For i = 0 To 3
                H(i, i) += lambda
            Next

            Dim dp = Solve(H, g)

            ' 固定参数（GraphPad 风格）
            If fixA Then dp(0) = 0
            If fixD Then dp(3) = 0

            Dim trial As FourPLParam = p
            trial.A += dp(0)
            trial.B += dp(1)
            trial.C += dp(2)
            trial.D += dp(3)

            ApplyConstraints(trial)

            Dim sse = CalcSSE(xv, yv, trial)

            If sse < lastSSE Then
                p = trial
                lastSSE = sse
                lambda *= 0.3
            Else
                lambda *= 10.0
            End If

            ' ---------- 收敛判据 ----------
            If Math.Abs(g.Sum(Function(v) Math.Abs(v))) < 0.000001 Then Exit For
        Next

        ' ---------------- 统计量 ----------------
        r2 = RSquared(xv, yv, p)
        adjR2 = AdjustedRSquared(xv, yv, p, fixA, fixD)
        aic = CalcAIC(xv, yv, p, fixA, fixD)
        rmse = CalcRMSE(xv, yv, p)

        ' ================== 参数置信区间（95%） ==================
        CalcConfidenceIntervals(
            x, y, p,
            fixA, fixD,
            ciLow,
            ciHigh
        )

        Return p
    End Function

    ' ===================== 残差 =====================
    Private Shared Function Residuals(x() As Double, y() As Double, p As FourPLParam) As Double()
        Return x.Select(Function(xi, i) y(i) - FourPLModel.Eval(xi, p)).ToArray()
    End Function

    Private Shared Function SSE(x() As Double, y() As Double, p As FourPLParam) As Double
        Return x.Select(Function(xi, i) y(i) - FourPLModel.Eval(xi, p)).
                 Sum(Function(e) e * e)
    End Function

    ' ===================== Jacobian =====================
    ' 参数顺序：A, B, C, D
    Private Shared Function Jacobian(
        x() As Double,
        p As FourPLParam,
        fixA As Boolean,
        fixD As Boolean
    ) As Double(,)

        Dim n = x.Length
        Dim J(n - 1, 3) As Double

        For i = 0 To n - 1

            Dim ratio = Math.Max(x(i) / p.C, 0.000000000001)
            Dim t = Math.Pow(ratio, p.B)          ' (x/C)^B
            Dim f = 1.0 + t
            Dim invf = 1.0 / f
            Dim invf2 = invf * invf
            Dim ln = Math.Log(ratio)

            ' ∂y/∂A
            J(i, 0) = If(fixA, 0.0, invf)

            ' ∂y/∂B
            J(i, 1) = -(p.A - p.D) * t * ln * invf2

            ' ∂y/∂C
            J(i, 2) = (p.A - p.D) * p.B * t * invf2 / p.C

            ' ∂y/∂D
            J(i, 3) = If(fixD, 0.0, 1.0 - invf)
        Next

        Return J
    End Function

    ' ===================== 参数约束 =====================
    Private Shared Sub ApplyConstraints(ByRef p As FourPLParam)
        p.A = Math.Max(0.0, p.A)
        p.D = Math.Max(p.D, p.A + 0.000000001)
        If Math.Abs(p.B) < 0.01 Then p.B = Math.Sign(p.B) * 0.01
        p.C = Math.Max(p.C, 0.000000001)
    End Sub

    ' ===================== 线性代数 =====================
    Private Shared Function Transpose(m(,) As Double) As Double(,)
        Dim t(m.GetLength(1) - 1, m.GetLength(0) - 1) As Double
        For i = 0 To m.GetLength(0) - 1
            For j = 0 To m.GetLength(1) - 1
                t(j, i) = m(i, j)
            Next
        Next
        Return t
    End Function

    Private Shared Function Mul(a(,) As Double, b(,) As Double) As Double(,)
        Dim r(a.GetLength(0) - 1, b.GetLength(1) - 1) As Double
        For i = 0 To a.GetLength(0) - 1
            For j = 0 To b.GetLength(1) - 1
                For k = 0 To a.GetLength(1) - 1
                    r(i, j) += a(i, k) * b(k, j)
                Next
            Next
        Next
        Return r
    End Function

    Private Shared Function Mul(a(,) As Double, v() As Double) As Double()
        Dim r(a.GetLength(0) - 1) As Double
        For i = 0 To a.GetLength(0) - 1
            For j = 0 To v.Length - 1
                r(i) += a(i, j) * v(j)
            Next
        Next
        Return r
    End Function

    Private Shared Function Solve(A(,) As Double, b() As Double) As Double()
        Dim n = b.Length
        Dim m(n - 1, n) As Double

        For i = 0 To n - 1
            For j = 0 To n - 1
                m(i, j) = A(i, j)
            Next
            m(i, n) = b(i)
        Next

        For i = 0 To n - 1
            Dim diag = m(i, i)
            For j = i To n
                m(i, j) /= diag
            Next
            For k = 0 To n - 1
                If k <> i Then
                    Dim f = m(k, i)
                    For j = i To n
                        m(k, j) -= f * m(i, j)
                    Next
                End If
            Next
        Next

        Dim x(n - 1) As Double
        For i = 0 To n - 1
            x(i) = m(i, n)
        Next
        Return x
    End Function

    Private Shared Function Invert(A(,) As Double) As Double(,)
        Dim n = A.GetLength(0)
        Dim aug(n - 1, 2 * n - 1) As Double

        ' 构造 [A | I]
        For i = 0 To n - 1
            For j = 0 To n - 1
                aug(i, j) = A(i, j)
            Next
            aug(i, n + i) = 1.0
        Next

        ' Gauss-Jordan
        For i = 0 To n - 1
            Dim diag = aug(i, i)
            For j = 0 To 2 * n - 1
                aug(i, j) /= diag
            Next

            For k = 0 To n - 1
                If k <> i Then
                    Dim f = aug(k, i)
                    For j = 0 To 2 * n - 1
                        aug(k, j) -= f * aug(i, j)
                    Next
                End If
            Next
        Next

        ' 提取逆矩阵
        Dim inv(n - 1, n - 1) As Double
        For i = 0 To n - 1
            For j = 0 To n - 1
                inv(i, j) = aug(i, n + j)
            Next
        Next

        Return inv
    End Function

    ' ===================== 统计量 =====================
    Private Shared Function RSquared(x() As Double, y() As Double, p As FourPLParam) As Double
        Dim meanY = y.Average()
        Dim ssTot = y.Sum(Function(v) (v - meanY) ^ 2)
        Dim ssRes = x.Select(Function(xi, i) y(i) - FourPLModel.Eval(xi, p)).
                        Sum(Function(e) e * e)
        If ssTot < 0.000000000001 Then Return 0
        Return 1.0 - ssRes / ssTot
    End Function

    Private Shared Function AdjustedRSquared(
        x() As Double,
        y() As Double,
        p As FourPLParam,
        fixA As Boolean,
        fixD As Boolean
    ) As Double
        Dim n = y.Length
        Dim k = 4
        If fixA Then k -= 1
        If fixD Then k -= 1
        Dim r2 = RSquared(x, y, p)
        Return 1.0 - (1.0 - r2) * (n - 1) / (n - k - 1)
    End Function

    Private Shared Function CalcSSE(
        x() As Double,
        y() As Double,
        p As FourPLParam
    ) As Double

        Dim s As Double = 0.0
        For i = 0 To x.Length - 1
            Dim e = y(i) - FourPLModel.Eval(x(i), p)
            s += e * e
        Next
        Return s

    End Function

    ' ================== 参数置信区间计算 ==================
    Private Shared Sub CalcConfidenceIntervals(
        x() As Double,
        y() As Double,
        p As FourPLParam,
        fixA As Boolean,
        fixD As Boolean,
        ByRef low() As Double,
        ByRef high() As Double
    )

        Dim J = Jacobian(x, p, fixA, fixD)
        Dim JT = Transpose(J)
        Dim JTJ = Mul(JT, J)
        Dim JTJinv = Invert(JTJ)

        Dim sse As Double = 0
        For i = 0 To x.Length - 1
            Dim e = y(i) - FourPLModel.Eval(x(i), p)
            sse += e * e
        Next

        Dim k = 4
        If fixA Then k -= 1
        If fixD Then k -= 1

        Dim sigma2 = sse / (x.Length - k)

        Dim cov(3) As Double
        For i = 0 To 3
            cov(i) = sigma2 * JTJinv(i, i)
        Next

        low = New Double(3) {}
        high = New Double(3) {}

        Dim values = {p.A, p.B, p.C, p.D}
        Dim t95 As Double = 1.96   ' n>20 近似 GraphPad

        For i = 0 To 3
            Dim se = Math.Sqrt(Math.Abs(cov(i)))
            low(i) = values(i) - t95 * se
            high(i) = values(i) + t95 * se
        Next
    End Sub


    Private Shared Function CalcRMSE(x() As Double, y() As Double, p As FourPLParam) As Double
        Dim sse = CalcSSE(x, y, p)
        Return Math.Sqrt(sse / y.Length)
    End Function

    Private Shared Function CalcAIC(
        x() As Double,
        y() As Double,
        p As FourPLParam,
        fixA As Boolean,
        fixD As Boolean
    ) As Double
        Dim n = y.Length
        Dim k = 4
        If fixA Then k -= 1
        If fixD Then k -= 1
        Dim sse = CalcSSE(x, y, p)
        If sse < 0.000000000001 Then sse = 0.000000000001
        Return n * Math.Log(sse / n) + 2 * k
    End Function

End Class